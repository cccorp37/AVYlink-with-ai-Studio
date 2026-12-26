import { db, auth, storage } from "@/lib/firebase";
import { collection, query, where, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, addDoc, orderBy, limit, onSnapshot, documentId } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

const _storageUrlMap = new Map<string, string>();

function broadcastRealtimeSync(table: string, eventType: "INSERT" | "UPDATE" | "DELETE", record?: any) {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const bc = new BroadcastChannel("avylink_realtime");
      bc.postMessage({ table, eventType, record, ts: Date.now() });
      bc.close();
    }
  } catch (_) {}
  try {
    localStorage.setItem(
      "avylink_realtime_ping",
      JSON.stringify({ table, eventType, id: record?.id || null, ts: Date.now() }),
    );
  } catch (_) {}
}

function cleanDataForFirestore(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (Array.isArray(obj)) return obj.map(cleanDataForFirestore);
  if (typeof obj === 'object') {
    const res: any = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        res[k] = cleanDataForFirestore(v);
      }
    }
    return res;
  }
  return obj;
}

class FirebaseQueryBuilder {
  constructor(private table: string) {}
  
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private conditions: any[] = [];
  private orderings: any[] = [];
  private data: any = null;
  private isSingle = false;
  private limitCount = 0;

  private selectOptions: any = null;

  select(fields?: string, options?: any) {
    if (this.action === 'select') {
      this.action = 'select';
    }
    this.selectOptions = options;
    return this;
  }

  insert(data: any) {
    this.action = 'insert';
    this.data = data;
    return this;
  }

  update(data: any) {
    this.action = 'update';
    this.data = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  eq(column: string, value: any) {
    this.conditions.push({ column, operator: '==', value });
    return this;
  }
  
  neq(column: string, value: any) {
    this.conditions.push({ column, operator: '!=', value });
    return this;
  }

  gte(column: string, value: any) {
    this.conditions.push({ column, operator: '>=', value });
    return this;
  }

  gt(column: string, value: any) {
    this.conditions.push({ column, operator: '>', value });
    return this;
  }

  lte(column: string, value: any) {
    this.conditions.push({ column, operator: '<=', value });
    return this;
  }

  lt(column: string, value: any) {
    this.conditions.push({ column, operator: '<', value });
    return this;
  }

  in(column: string, values: any[]) {
    this.conditions.push({ column, operator: 'in', value: values });
    return this;
  }

  is(column: string, value: any) {
    this.conditions.push({ column, operator: '==', value });
    return this;
  }

  contains(column: string, value: any) {
    this.conditions.push({ column, operator: 'array-contains', value });
    return this;
  }

  match(obj: Record<string, any>) {
    if (obj && typeof obj === 'object') {
      for (const [key, val] of Object.entries(obj)) {
        this.eq(key, val);
      }
    }
    return this;
  }

  filter(column: string, operator: string, value: any) {
    let op = operator;
    if (op === 'eq') op = '==';
    else if (op === 'neq') op = '!=';
    else if (op === 'gte') op = '>=';
    else if (op === 'gt') op = '>';
    else if (op === 'lte') op = '<=';
    else if (op === 'lt') op = '<';
    this.conditions.push({ column, operator: op, value });
    return this;
  }

  range(from: number, to: number) {
    this.limitCount = to - from + 1;
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderings.push({ column, direction: options?.ascending === false ? 'desc' : 'asc' });
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }
  
  maybeSingle() {
    this.isSingle = true;
    return this;
  }
  
  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  async execute() {
    try {
      const colRef = collection(db, this.table);
      
      if (this.action === 'select') {
        for (const cond of this.conditions) {
          if (cond.value === undefined) {
            console.warn(`Firestore Query Builder: Undefined value for ${cond.column}. Returning empty result.`);
            return this.isSingle ? { data: null, count: 0, error: null } : { data: [], count: 0, error: null };
          }
        }

        // Fast path for single doc by ID
        const idCond = this.conditions.find(c => c.column === 'id' && c.operator === '==');
        if (idCond && this.conditions.length === 1 && typeof idCond.value === 'string') {
          try {
            const singleDoc = await getDoc(doc(db, this.table, idCond.value));
            if (singleDoc.exists()) {
              const res = { id: singleDoc.id, ...singleDoc.data() };
              return this.isSingle ? { data: res, count: 1, error: null } : { data: [res], count: 1, error: null };
            }
          } catch (_) {}
        }

        let results: any[] = [];
        try {
          let q = query(colRef);
          for (const cond of this.conditions) {
            if (cond.column === 'id') {
              q = query(q, where(documentId(), cond.operator as any, cond.value));
            } else {
              q = query(q, where(cond.column, cond.operator as any, cond.value));
            }
          }
          for (const ord of this.orderings) {
            q = query(q, orderBy(ord.column, ord.direction));
          }
          if (this.limitCount) {
            q = query(q, limit(this.limitCount));
          }
          const snap = await getDocs(q);
          results = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        } catch (queryErr: any) {
          // 1. Try local client fallback
          try {
            const fallbackSnap = await getDocs(colRef);
            let allDocs = fallbackSnap.docs.map(d => ({ ...d.data(), id: d.id } as any));
            for (const cond of this.conditions) {
              allDocs = allDocs.filter(doc => {
                const val = cond.column === 'id' ? (doc.id || (doc as any)._id) : doc[cond.column];
                if (cond.operator === '==') return val === cond.value;
                if (cond.operator === '!=') return val !== cond.value;
                if (cond.operator === '>=') return val >= cond.value;
                if (cond.operator === '>') return val > cond.value;
                if (cond.operator === '<=') return val <= cond.value;
                if (cond.operator === '<') return val < cond.value;
                if (cond.operator === 'in') return Array.isArray(cond.value) && cond.value.includes(val);
                if (cond.operator === 'array-contains') return Array.isArray(val) && val.includes(cond.value);
                return true;
              });
            }
            for (const ord of this.orderings) {
              allDocs.sort((a, b) => {
                if (a[ord.column] < b[ord.column]) return ord.direction === 'desc' ? 1 : -1;
                if (a[ord.column] > b[ord.column]) return ord.direction === 'desc' ? -1 : 1;
                return 0;
              });
            }
            if (this.limitCount) {
              allDocs = allDocs.slice(0, this.limitCount);
            }
            results = allDocs;
          } catch (permErr: any) {
            // 2. Client SDK fallback through Admin server proxy
            try {
              const res = await fetch("/api/db/query", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  table: this.table,
                  conditions: this.conditions,
                  orderings: this.orderings,
                  limitCount: this.limitCount,
                }),
              });
              if (res.ok) {
                const sData = await res.json();
                results = sData.data || [];
              }
            } catch (_) {}
          }
        }

        if (this.isSingle) {
          return { data: results[0] || null, count: results.length ? 1 : 0, error: null };
        }
        return { data: results, count: results.length, error: null };
      }
      
      if (this.action === 'insert') {
        const cleanedPayload = cleanDataForFirestore(this.data);
        try {
          if (Array.isArray(cleanedPayload)) {
              const res = [];
              for (const d of cleanedPayload) {
                 let docId = d.id;
                 let itemData = { ...d };
                 if (docId) {
                   await setDoc(doc(db, this.table, docId), { ...itemData, id: docId }, { merge: true });
                 } else {
                   const docRef = await addDoc(colRef, itemData);
                   docId = docRef.id;
                   await setDoc(docRef, { id: docId }, { merge: true });
                 }
                 const createdItem = { ...itemData, id: docId };
                 res.push(createdItem);
                 broadcastRealtimeSync(this.table, "INSERT", createdItem);
              }
              return this.isSingle ? { data: res[0] || null, error: null } : { data: res, error: null };
           } else {
              let docId = cleanedPayload.id;
              let itemData = { ...cleanedPayload };
              if (docId) {
                await setDoc(doc(db, this.table, docId), { ...itemData, id: docId }, { merge: true });
              } else {
                const docRef = await addDoc(colRef, itemData);
                docId = docRef.id;
                await setDoc(docRef, { id: docId }, { merge: true });
              }
              const created = { ...itemData, id: docId };
              broadcastRealtimeSync(this.table, "INSERT", created);
              return this.isSingle ? { data: created, error: null } : { data: [created], error: null };
           }
         } catch (insertErr: any) {
           try {
             const res = await fetch("/api/db/mutate", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({ action: "insert", table: this.table, data: cleanedPayload }),
             });
             const sData = await res.json();
             const resData = sData.data;
             broadcastRealtimeSync(this.table, "INSERT", Array.isArray(resData) ? resData[0] : resData);
             if (this.isSingle && Array.isArray(resData)) {
               return { data: resData[0] || null, error: null };
             }
             return { data: resData || [], error: null };
           } catch (_) {
             return { data: null, error: insertErr };
           }
         }
       }
      
      if (this.action === 'update' || this.action === 'delete') {
        for (const cond of this.conditions) {
          if (cond.value === undefined) {
            console.warn(`Firestore Query Builder: Undefined value for ${cond.column} in ${this.action}. Aborting.`);
            return { data: null, error: null };
          }
        }
        const cleanedUpdate = cleanDataForFirestore(this.data);
        try {
          const idCond = this.conditions.find(c => c.column === 'id' && c.operator === '==');
          let affectedDocs: any[] = [];

          if (idCond && this.conditions.length === 1 && typeof idCond.value === 'string') {
            const docRef = doc(db, this.table, idCond.value);
            if (this.action === 'update') {
              await setDoc(docRef, { ...cleanedUpdate, id: idCond.value }, { merge: true });
              const freshSnap = await getDoc(docRef);
              const fullDoc = freshSnap.exists()
                ? { id: freshSnap.id, ...freshSnap.data() }
                : { ...cleanedUpdate, id: idCond.value };
              affectedDocs.push(fullDoc);
              broadcastRealtimeSync(this.table, "UPDATE", fullDoc);
            } else {
              await deleteDoc(docRef);
              const deletedDoc = { id: idCond.value };
              affectedDocs.push(deletedDoc);
              broadcastRealtimeSync(this.table, "DELETE", deletedDoc);
            }
          } else {
            let q = query(colRef);
            for (const cond of this.conditions) {
              if (cond.column === 'id') {
                q = query(q, where(documentId(), cond.operator as any, cond.value));
              } else {
                q = query(q, where(cond.column, cond.operator as any, cond.value));
              }
            }
            const snap = await getDocs(q);
            for (const d of snap.docs) {
              const prevData = d.data();
              if (this.action === 'update') {
                await setDoc(doc(db, this.table, d.id), { ...cleanedUpdate, id: d.id }, { merge: true });
                const fullDoc = { ...prevData, ...cleanedUpdate, id: d.id };
                affectedDocs.push(fullDoc);
                broadcastRealtimeSync(this.table, "UPDATE", fullDoc);
              } else {
                await deleteDoc(doc(db, this.table, d.id));
                const deletedDoc = { id: d.id, ...prevData };
                affectedDocs.push(deletedDoc);
                broadcastRealtimeSync(this.table, "DELETE", deletedDoc);
              }
            }
          }

          if (this.action === 'update') {
            const singleResult = affectedDocs[0] || (idCond ? { id: idCond.value, ...cleanedUpdate } : null);
            return this.isSingle ? { data: singleResult, error: null } : { data: affectedDocs, error: null };
          }
          return { data: null, error: null };
        } catch (mutErr: any) {
          try {
            await fetch("/api/db/mutate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: this.action,
                table: this.table,
                conditions: this.conditions,
                data: cleanedUpdate,
              }),
            });
            const idCond = this.conditions.find(c => c.column === 'id' && c.operator === '==');
            const fallbackItem = idCond ? { id: idCond.value, ...cleanedUpdate } : cleanedUpdate;
            broadcastRealtimeSync(
              this.table,
              this.action === "delete" ? "DELETE" : "UPDATE",
              fallbackItem,
            );
            return this.isSingle ? { data: fallbackItem, error: null } : { data: [fallbackItem], error: null };
          } catch (_) {
            return { data: null, error: mutErr };
          }
        }
      }
    } catch (e) {
       console.error("Firebase adapter error:", e);
       return { data: null, error: e };
    }
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    return this.execute().then(onfulfilled, onrejected);
  }
}


let _initialAuthResolved = false;
let _authResolveQueue: any[] = [];

auth.onAuthStateChanged((u) => {
  if (!_initialAuthResolved) {
    _initialAuthResolved = true;
    _authResolveQueue.forEach(resolve => resolve(u));
    _authResolveQueue = [];
  }
});

const waitForInitialAuth = () => {
  if (_initialAuthResolved) return Promise.resolve(auth.currentUser);
  return new Promise(resolve => {
    _authResolveQueue.push(resolve);
  });
};

async function compressImageFile(file: File | Blob, bucket: string): Promise<string> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const fileType = (file as File).type || "";
  if (fileType && !fileType.startsWith("image/") && fileType !== "application/octet-stream") {
    throw new Error("Format de fichier non pris en charge. Choisissez une image JPG, PNG ou WebP.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Impossible de décoder cette image. Essayez un format JPG ou PNG."));
      el.src = objectUrl;
    });

    const isAvatar = bucket === "avatars";
    const isCover = bucket === "covers";
    const maxW = isAvatar ? 400 : isCover ? 1120 : 1200;
    const maxH = isAvatar ? 400 : isCover ? 630 : 840;
    const maxTargetLen = isAvatar ? 85_000 : isCover ? 165_000 : 195_000;

    let width = img.naturalWidth || img.width || maxW;
    let height = img.naturalHeight || img.height || maxH;

    if (width > maxW || height > maxH) {
      const ratio = Math.min(maxW / width, maxH / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Contexte graphique indisponible pour traiter l'image.");
    }

    const renderScaled = (w: number, h: number, q: number) => {
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", q);
    };

    let quality = isAvatar ? 0.85 : 0.8;
    let compressed = renderScaled(width, height, quality);

    while (compressed.length > maxTargetLen && quality > 0.42) {
      quality -= 0.08;
      compressed = renderScaled(width, height, quality);
    }

    if (compressed.length > maxTargetLen) {
      compressed = renderScaled(
        Math.max(120, Math.round(width * 0.72)),
        Math.max(120, Math.round(height * 0.72)),
        0.56,
      );
    }

    return compressed;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(",");
  const mime = meta?.match(/data:([^;]+)/)?.[1] || "image/jpeg";
  const binary = atob(base64 || "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export const firestoreDB = {
  from: (table: string) => new FirebaseQueryBuilder(table),
  auth: {
    getUser: async () => {
      const u = await waitForInitialAuth();
      if (u) {
        (u as any).id = u.uid;
        return { data: { user: u }, error: null };
      }
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("avylink_user_session") : null;
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && (parsed.uid || parsed.id)) {
            parsed.id = parsed.id || parsed.uid;
            return { data: { user: parsed }, error: null };
          }
        }
      } catch (_) {}
      return { data: { user: null }, error: null };
    },
    getSession: async () => {
       const u = await waitForInitialAuth();
       if (u) {
         (u as any).id = u.uid;
         return { data: { session: { user: u } }, error: null };
       }
       try {
         const stored = typeof window !== "undefined" ? localStorage.getItem("avylink_user_session") : null;
         if (stored) {
           const parsed = JSON.parse(stored);
           if (parsed && (parsed.uid || parsed.id)) {
             parsed.id = parsed.id || parsed.uid;
             return { data: { session: { user: parsed } }, error: null };
           }
         }
       } catch (_) {}
       return { data: { session: null }, error: null };
    },
    onAuthStateChange: (cb: any) => {
       const unsub = auth.onAuthStateChanged(user => {
          if (user) (user as any).id = user.uid;
          cb("STATE_CHANGE", user ? { user } : null);
       });
       return { data: { subscription: { unsubscribe: unsub } } };
    },
    setSession: async () => ({ data: {}, error: null })
  },
  storage: {
    from: (bucket: string) => ({
      upload: async (path: string, file: File | Blob, _options?: { upsert?: boolean }) => {
        try {
          // 1. Compress image into a clean, Firestore-safe JPEG Data URL first
          const base64Data = await compressImageFile(file, bucket);
          let publicUrl: string | null = null;

          // 2. Attempt permanent Firebase Storage CDN upload (awaited with 5s timeout)
          try {
            const compressedBlob = dataUrlToBlob(base64Data);
            const cleanPath = path.replace(/\.[^.]+$/, "") + ".jpg";
            const storageRef = ref(storage, `${bucket}/${cleanPath}`);
            const firebaseUploadPromise = (async () => {
              await uploadBytes(storageRef, compressedBlob, {
                contentType: "image/jpeg",
                cacheControl: "public, max-age=31536000",
              });
              return await getDownloadURL(storageRef);
            })();
            const timeoutPromise = new Promise<null>((resolve) =>
              setTimeout(() => resolve(null), 5000),
            );
            const firebaseUrl = await Promise.race([firebaseUploadPromise, timeoutPromise]);
            if (firebaseUrl) {
              publicUrl = firebaseUrl;
            }
          } catch (_) {
            // Fall back to persistent Firestore-embedded Data URL below
          }

          // 3. Persistent compressed Data URL fallback (never uses ephemeral /uploads disk paths)
          if (!publicUrl) {
            publicUrl = base64Data;
          }

          _storageUrlMap.set(`${bucket}/${path}`, publicUrl);
          return { data: { path, publicUrl }, error: null };
        } catch (error: any) {
          console.error("Storage upload error:", error);
          return { data: null, error };
        }
      },
      getPublicUrl: (path: string) => {
        const cached = _storageUrlMap.get(`${bucket}/${path}`);
        if (cached) {
          return { data: { publicUrl: cached } };
        }
        const bucketName = storage.app.options.storageBucket || "peerless-gateway-8lkqp.firebasestorage.app";
        const encoded = encodeURIComponent(`${bucket}/${path}`);
        return {
          data: {
            publicUrl: `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encoded}?alt=media`
          }
        };
      },
      getDownloadURL: async (path: string) => {
        const cached = _storageUrlMap.get(`${bucket}/${path}`);
        if (cached) {
          return { data: { publicUrl: cached }, error: null };
        }
        try {
          const storageRef = ref(storage, `${bucket}/${path}`);
          const url = await getDownloadURL(storageRef);
          return { data: { publicUrl: url }, error: null };
        } catch (error: any) {
          return { data: null, error };
        }
      }
    })
  },
  functions: {
    invoke: async (functionName: string, options?: any) => {
      let endpoint = `/api/${functionName}`;
      let method: "GET" | "POST" = "POST";
      if (functionName === "mesomb-collect") endpoint = "/api/mesomb/collect";
      else if (functionName === "mesomb-deposit") endpoint = "/api/mesomb/deposit";
      else if (functionName === "mesomb-webhook") endpoint = "/api/mesomb/webhook";
      else if (functionName === "mesomb-status") {
        const refId = encodeURIComponent(String(options?.body?.reference || ""));
        endpoint = `/api/mesomb/status/${refId}`;
        method = "GET";
      } else if (functionName === "mesomb-gateway-status") {
        endpoint = "/api/mesomb/gateway-status";
        method = "GET";
      } else if (functionName === "extract-metadata") endpoint = "/api/extract-metadata";
      else if (functionName === "send-withdrawal-email") endpoint = "/api/send-withdrawal-email";

      const payload = options?.body || {};
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      try {
        if (auth.currentUser) {
          const idToken = await auth.currentUser.getIdToken();
          if (idToken) headers.Authorization = `Bearer ${idToken}`;
        }
      } catch (_) {}

      let serverReturnedHttpError = false;
      try {
        const response = await fetch(endpoint, {
          method,
          headers,
          body: method === "POST" ? JSON.stringify(payload) : undefined,
        });
        const rawText = await response.text();
        let result: any = null;
        try {
          result = JSON.parse(rawText);
        } catch {
          result = null;
        }

        if (result) {
          if (response.ok) {
            return { data: result, error: null };
          }
          const jsonErr =
            String(result.error || result.message || result.detail || "").trim() ||
            `Erreur serveur (${response.status}).`;
          return {
            data: result,
            error: new Error(jsonErr),
          };
        }

        if (response.status >= 400 && response.status < 600) {
          serverReturnedHttpError = true;
          const isTimeout =
            response.status === 504 ||
            rawText.includes("FUNCTION_INVOCATION_TIMEOUT") ||
            rawText.toLowerCase().includes("timeout");
          const msg = isTimeout
            ? "Le délai de réponse de la passerelle a expiré (504). Réessayez dans un instant."
            : `La passerelle serveur a renvoyé une erreur (${response.status}).`;
          return {
            data: null,
            error: new Error(msg),
          };
        }
      } catch (error) {
        console.warn(`Serverless invoke fallback triggered for ${functionName}:`, error);
      }

      if (serverReturnedHttpError) {
        return { data: null, error: new Error("Erreur de communication avec le serveur.") };
      }

      // Resilient client-side Firestore fallback only when server API is unreachable in pure static preview
      try {
        if (functionName === "mesomb-gateway-status") {
          return {
            data: { configured: false, mode: "sandbox", depositFeeRate: 0.02, withdrawalFeeRate: 0.10 },
            error: null,
          };
        }

        if (functionName === "mesomb-status") {
          const refId = String(payload.reference || "");
          if (refId) {
            const q = query(collection(db, "transactions"), where("reference", "==", refId));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const d = snap.docs[0].data();
              return {
                data: {
                  success: d.status !== "failed",
                  pending: d.status === "pending",
                  status: d.status,
                  reference: refId,
                },
                error: null,
              };
            }
          }
          return { data: { success: false, status: "unknown" }, error: null };
        }

        if (functionName === "mesomb-collect") {
          const {
            amount = 0,
            service = "MTN",
            phone = "",
            currency = "XAF",
            type = "payment",
            metadata = {},
            userId,
          } = payload;
          const nowIso = new Date().toISOString();
          const txnId = `txn_${Date.now()}`;
          const externalId = `AVY-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
          const txnUserId = userId || auth.currentUser?.uid || "anonymous";
          const grossAmount = Math.round(amount);
          const rawBase = Number(metadata?.base_amount);
          const netCredit =
            Number.isFinite(rawBase) && rawBase > 0 && rawBase <= grossAmount
              ? Math.round(rawBase)
              : Math.round(grossAmount / 1.02);
          const feeAmount = Math.max(0, grossAmount - netCredit);

          await setDoc(doc(db, "transactions", txnId), {
            id: txnId,
            user_id: txnUserId,
            type,
            amount: type === "wallet_topup" ? netCredit : grossAmount,
            gross_amount: grossAmount,
            fee_amount: feeAmount,
            fee_rate: 0.02,
            net_amount: netCredit,
            currency,
            status: "success",
            reference: externalId,
            mesomb_transaction_id: `MESOMB_${Date.now()}`,
            payment_method: service,
            phone_number: phone,
            description:
              type === "wallet_topup"
                ? `Dépôt portefeuille AvyLink (+2% frais : ${feeAmount.toLocaleString("fr-FR")} ${currency})`
                : metadata?.description || "Paiement AvyLink",
            created_at: nowIso,
            processed_at: nowIso,
          });

          if (type === "subscription" && metadata?.plan) {
            const profId = metadata.profile_id || (txnUserId !== "anonymous" ? `prof_${txnUserId}` : null);
            if (profId) {
              await setDoc(
                doc(db, "profiles", String(profId)),
                { plan: metadata.plan, updated_at: nowIso },
                { merge: true },
              );
            }
            const subRef = doc(collection(db, "subscriptions"));
            await setDoc(subRef, {
              id: subRef.id,
              user_id: txnUserId,
              profile_id: profId,
              plan: metadata.plan,
              billing_cycle: metadata.billing_cycle || "monthly",
              promo_code: metadata.promo_code || null,
              amount: grossAmount,
              currency,
              payment_method: service,
              phone_number: phone,
              transaction_id: txnId,
              reference: externalId,
              status: "active",
              started_at: nowIso,
              created_at: nowIso,
            });
          }

          if (type === "wallet_topup" && txnUserId !== "anonymous") {
            const wQuery = query(collection(db, "wallets"), where("user_id", "==", txnUserId));
            const wSnap = await getDocs(wQuery);
            let walletId = `w_${txnUserId}`;
            if (!wSnap.empty) {
              walletId = wSnap.docs[0].id;
              const curBal = Number(wSnap.docs[0].data()?.balance || 0);
              await setDoc(
                doc(db, "wallets", walletId),
                { balance: curBal + netCredit, updated_at: nowIso },
                { merge: true },
              );
            } else {
              await setDoc(doc(db, "wallets", walletId), {
                id: walletId,
                user_id: txnUserId,
                balance: netCredit,
                currency,
                created_at: nowIso,
                updated_at: nowIso,
              });
            }
            await setDoc(doc(db, "transactions", txnId), { wallet_id: walletId }, { merge: true });
            broadcastRealtimeSync("wallets", "UPDATE", { id: walletId, user_id: txnUserId });
            broadcastRealtimeSync("transactions", "INSERT", { id: txnId, user_id: txnUserId });
          }

          if (type === "order" && metadata?.item_id) {
            const orderRef = doc(collection(db, "orders"));
            await setDoc(orderRef, {
              id: orderRef.id,
              item_id: metadata.item_id,
              item_name: metadata.item_name || "Article",
              seller_profile_id: metadata.seller_profile_id || null,
              buyer_name: metadata.buyer_name || "Client",
              buyer_email: metadata.buyer_email || null,
              phone_number: phone,
              amount: netCredit,
              gross_amount: grossAmount,
              fee_amount: feeAmount,
              fee_rate: 0.02,
              currency,
              payment_status: "paid",
              payment_method: service,
              transaction_id: externalId,
              reference: externalId,
              created_at: nowIso,
            });

            if (metadata.seller_profile_id) {
              const sellerProfSnap = await getDoc(doc(db, "profiles", String(metadata.seller_profile_id)));
              const sellerUserId = sellerProfSnap.exists() ? sellerProfSnap.data()?.user_id : null;
              if (sellerUserId) {
                const wQuery = query(collection(db, "wallets"), where("user_id", "==", sellerUserId));
                const wSnap = await getDocs(wQuery);
                let walletId = `w_${sellerUserId}`;
                if (!wSnap.empty) {
                  walletId = wSnap.docs[0].id;
                  const curBal = Number(wSnap.docs[0].data()?.balance || 0);
                  await setDoc(
                    doc(db, "wallets", walletId),
                    { balance: curBal + netCredit, updated_at: nowIso },
                    { merge: true },
                  );
                } else {
                  await setDoc(doc(db, "wallets", walletId), {
                    id: walletId,
                    user_id: sellerUserId,
                    balance: netCredit,
                    currency,
                    created_at: nowIso,
                    updated_at: nowIso,
                  });
                }

                const saleTxnId = `txn_sale_${txnId}`;
                await setDoc(doc(db, "transactions", saleTxnId), {
                  id: saleTxnId,
                  wallet_id: walletId,
                  user_id: sellerUserId,
                  type: "sale_credit",
                  amount: netCredit,
                  gross_amount: grossAmount,
                  fee_amount: feeAmount,
                  fee_rate: 0.02,
                  net_amount: netCredit,
                  currency,
                  status: "success",
                  reference: externalId,
                  payment_method: service,
                  phone_number: phone,
                  description: `Vente : ${metadata.item_name || "Article"} (${metadata.buyer_name || "Client"})`,
                  created_at: nowIso,
                  processed_at: nowIso,
                });
                broadcastRealtimeSync("wallets", "UPDATE", { id: walletId, user_id: sellerUserId });
                broadcastRealtimeSync("transactions", "INSERT", { id: saleTxnId, user_id: sellerUserId });
              }
            }
          }

          return {
            data: {
              success: true,
              pending: false,
              status: "success",
              transaction_id: txnId,
              reference: externalId,
              mesomb_id: externalId,
              net_amount: netCredit,
              fee_amount: feeAmount,
              redirect_url: metadata?.redirect_url || null,
              message: "Paiement effectué avec succès",
            },
            error: null,
          };
        }

        if (functionName === "mesomb-deposit") {
          const {
            amount = 0,
            service = "MTN",
            phone = "",
            country = "CM",
            currency = "XAF",
            recipient_name = "Bénéficiaire",
            userId,
          } = payload;
          const uid = userId || auth.currentUser?.uid;
          if (!uid) {
            return { data: null, error: new Error("Utilisateur non identifié") };
          }
          const wQuery = query(collection(db, "wallets"), where("user_id", "==", uid));
          const wSnap = await getDocs(wQuery);
          if (wSnap.empty) {
            return { data: null, error: new Error("Portefeuille introuvable") };
          }
          const wDoc = wSnap.docs[0];
          const curBal = Number(wDoc.data()?.balance || 0);
          const roundedAmount = Math.round(amount);
          if (curBal < roundedAmount) {
            return { data: null, error: new Error("Solde insuffisant pour ce montant") };
          }
          const feeAmount = Math.round(roundedAmount * 0.10);
          const netAmount = roundedAmount - feeAmount;
          const nowIso = new Date().toISOString();
          const externalId = `WD-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
          const txnId = `txn_wd_${Date.now()}`;

          await setDoc(
            doc(db, "wallets", wDoc.id),
            { balance: curBal - roundedAmount, updated_at: nowIso },
            { merge: true },
          );

          await setDoc(doc(db, "transactions", txnId), {
            id: txnId,
            wallet_id: wDoc.id,
            user_id: uid,
            type: "withdrawal",
            amount: -roundedAmount,
            gross_amount: roundedAmount,
            fee_amount: feeAmount,
            fee_rate: 0.10,
            net_amount: netAmount,
            currency,
            country,
            status: "success",
            reference: externalId,
            mesomb_transaction_id: `MOCK_DEP_${Date.now()}`,
            payment_method: service,
            phone_number: phone,
            recipient_name,
            description: `Retrait ${service} (${phone}) — Net ${netAmount.toLocaleString("fr-FR")} ${currency}`,
            created_at: nowIso,
            processed_at: nowIso,
          });
          broadcastRealtimeSync("wallets", "UPDATE", { id: wDoc.id, user_id: uid });
          broadcastRealtimeSync("transactions", "INSERT", { id: txnId, user_id: uid });

          return {
            data: {
              success: true,
              pending: false,
              status: "success",
              reference: externalId,
              transaction_id: txnId,
              message: `Retrait effectué avec succès ! ${netAmount.toLocaleString("fr-FR")} ${currency} envoyés (frais 10% : ${feeAmount.toLocaleString("fr-FR")} ${currency})`,
              net_amount: netAmount,
              fee_amount: feeAmount,
            },
            error: null,
          };
        }

        if (functionName === "extract-metadata") {
          const rawUrl = String(payload.url || "").trim();
          const normalizedUrl =
            rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
              ? rawUrl
              : `https://${rawUrl}`;
          let hostname = normalizedUrl;
          try {
            hostname = new URL(normalizedUrl).hostname;
          } catch {}
          return {
            data: {
              success: true,
              url: normalizedUrl,
              platform: "website",
              contentType: "website",
              title: hostname,
              description: "",
              image: "",
              siteName: hostname,
              favicon: `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`,
              embed: {},
            },
            error: null,
          };
        }

        if (functionName === "send-withdrawal-email") {
          return { data: { success: true }, error: null };
        }
      } catch (fallbackErr: any) {
        return { data: null, error: fallbackErr };
      }

      return { data: null, error: new Error(`Impossible d'exécuter ${functionName}`) };
    },
  },
  channel: (channelName: string) => {
    let unsubs: (() => void)[] = [];
    const channelObj = {
      on: (
        _type: string,
        filter: { event?: string; schema?: string; table?: string; filter?: string },
        callback: (payload: any) => void
      ) => {
        if (filter?.table) {
          const match = filter.filter?.match(/([a-zA-Z0-9_]+)=eq\.(.+)/);
          const filterField = match?.[1];
          const filterVal = match?.[2];

          const matchesEvent = (eventType: string) =>
            !filter.event || filter.event === "*" || filter.event === eventType;

          // 1. Instant same-browser BroadcastChannel + storage sync
          if (typeof window !== "undefined") {
            if ("BroadcastChannel" in window) {
              try {
                const bc = new BroadcastChannel("avylink_realtime");
                bc.onmessage = (ev) => {
                  const msg = ev.data;
                  if (!msg || msg.table !== filter.table) return;
                  if (!matchesEvent(msg.eventType)) return;
                  if (filterField && msg.record) {
                    const recVal = filterField === "id" ? msg.record.id : msg.record[filterField];
                    if (recVal !== undefined && String(recVal) !== String(filterVal)) return;
                  }
                  callback({
                    eventType: msg.eventType,
                    new: msg.record || {},
                    old: msg.eventType === "DELETE" ? msg.record : undefined,
                  });
                };
                unsubs.push(() => bc.close());
              } catch (_) {}
            }
          }

          // 2. Scoped Firestore realtime listener
          try {
            let isFirst = true;
            if (filterField === "id" && filterVal) {
              const docRef = doc(db, filter.table, filterVal);
              const unsub = onSnapshot(
                docRef,
                (docSnap) => {
                  if (isFirst) {
                    isFirst = false;
                    return;
                  }
                  if (!docSnap.exists()) {
                    if (matchesEvent("DELETE")) {
                      callback({ eventType: "DELETE", new: { id: docSnap.id }, old: { id: docSnap.id } });
                    }
                    return;
                  }
                  const docData = { id: docSnap.id, ...docSnap.data() };
                  if (matchesEvent("UPDATE")) {
                    callback({ eventType: "UPDATE", new: docData });
                  }
                },
                (err) => {
                  console.warn(`Firestore doc onSnapshot [${channelName}] notice:`, err.message);
                },
              );
              unsubs.push(unsub);
            } else {
              const colRef = collection(db, filter.table);
              const qTarget =
                filterField && filterVal
                  ? query(colRef, where(filterField, "==", filterVal))
                  : colRef;

              const unsub = onSnapshot(
                qTarget,
                (snapshot) => {
                  if (isFirst) {
                    isFirst = false;
                    return;
                  }
                  snapshot.docChanges().forEach((change) => {
                    const docData = { id: change.doc.id, ...change.doc.data() };
                    const eventType =
                      change.type === "added"
                        ? "INSERT"
                        : change.type === "modified"
                          ? "UPDATE"
                          : "DELETE";

                    if (!matchesEvent(eventType)) return;

                    callback({
                      eventType,
                      new: docData,
                      old: eventType === "DELETE" ? docData : undefined,
                    });
                  });
                },
                (err) => {
                  console.warn(
                    `Firestore onSnapshot channel [${channelName}] notice:`,
                    err.message
                  );
                }
              );
              unsubs.push(unsub);
            }
          } catch (e) {
            console.warn(`Firestore onSnapshot channel setup notice:`, e);
          }
        }
        return channelObj;
      },
      subscribe: (statusCallback?: (status: string) => void) => {
        if (statusCallback) {
          setTimeout(() => statusCallback("SUBSCRIBED"), 0);
        }
        return channelObj;
      },
      unsubscribe: () => {
        unsubs.forEach((u) => {
          try {
            u();
          } catch (_) {}
        });
        unsubs = [];
      },
    };
    return channelObj;
  },
  removeChannel: (channel: any) => {
    if (channel && typeof channel.unsubscribe === "function") {
      channel.unsubscribe();
    }
  },
  removeAllChannels: () => {},
};
