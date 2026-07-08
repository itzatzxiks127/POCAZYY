const DB_NAME = "PocaListDB";
const DB_VERSION = 1;

let db;

function openDB() {
  return new Promise((resolve, reject) => {

    const request =
      indexedDB.open(
        DB_NAME,
        DB_VERSION
      );

    request.onupgradeneeded = e => {

      db = e.target.result;

      if (!db.objectStoreNames.contains("cards")) {

        const store =
          db.createObjectStore(
            "cards",
            {
              keyPath: "id"
            }
          );

        store.createIndex(
          "artist",
          "artist"
        );

        store.createIndex(
          "album",
          "album"
        );

        store.createIndex(
          "member",
          "member"
        );

      }

      if (
        !db.objectStoreNames.contains(
          "masterData"
        )
      ) {

        db.createObjectStore(
          "masterData",
          {
            keyPath: "key"
          }
        );

      }

    };

    request.onsuccess = e => {
      db = e.target.result;
      resolve(db);
    };

    request.onerror = e => {
  console.error(e);
  reject(e);
};
  });
}async function saveCard(card){

  return new Promise((resolve,reject)=>{

    const tx =
      db.transaction(
        "cards",
        "readwrite"
      );

    tx
      .objectStore("cards")
      .put(card);

    tx.oncomplete=()=>resolve();

    tx.onerror=e=>reject(e);

  });

}

async function getCards(){

  return new Promise(resolve => {

    const tx =
      db.transaction(
        "cards",
        "readonly"
      );

    const req =
      tx.objectStore("cards")
      .getAll();

    req.onsuccess =
      () => resolve(req.result);

  });

}async function deleteCard(id){

  return new Promise((resolve, reject)=>{

    const tx = db.transaction(
      "cards",
      "readwrite"
    );

    tx.objectStore("cards").delete(id);

    tx.oncomplete = () => resolve();

    tx.onerror = e => reject(e);

  });

}

async function saveMasterData(data){

  return new Promise(resolve => {

    const tx =
      db.transaction(
        "masterData",
        "readwrite"
      );

    tx.objectStore("masterData")
      .put({
        key: "main",
        data
      });

    tx.oncomplete = resolve;

  });

}async function getMasterData(){

  return new Promise(resolve => {

    const tx =
      db.transaction(
        "masterData",
        "readonly"
      );

    const req =
      tx.objectStore("masterData")
      .get("main");

    req.onsuccess = () => {

      resolve(
        req.result?.data || {}
      );

    };

  });

}