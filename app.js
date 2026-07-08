const cardList = document.getElementById("cardList");
const searchInput = document.getElementById("searchInput");

const modal = document.getElementById("modal");
const addBtn = document.getElementById("addBtn");
const saveBtn = document.getElementById("saveBtn");

const artistInput = document.getElementById("artistInput");
const albumSelect = document.getElementById("albumSelect");
const memberInput = document.getElementById("memberInput");

const nameInput = document.getElementById("nameInput");
const albumNameInput = document.getElementById("albumNameInput");
const sourceInput = document.getElementById("sourceInput");
const fileInput = document.getElementById("fileInput");

const frame = document.getElementById("frame");
const frameImg = document.getElementById("frameImg");

const detailInput = document.getElementById("detailInput");

const deleteBar = document.getElementById("deleteBar");
const deleteCount = document.getElementById("deleteCount");
// ===== 데이터 =====
let items = [];

let masterData = JSON.parse(localStorage.getItem("masterData")) || {};
function saveMaster() {
  localStorage.setItem(
    "masterData",
    JSON.stringify(masterData)
  );
}
if (!masterData || typeof masterData !== "object") {
  masterData = {};
  saveMaster();
}

let fileBase64 = "";
let currentGroup = "all";
let currentType = "all";
let deleteMode = false;
let currentCard = null;

// ===== 이미지 =====
fileInput.onchange = e => {

  const file = e.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {

    const img = new Image();

    img.onload = () => {

      const canvas = document.createElement("canvas");

      const ctx = canvas.getContext("2d");

      let width = img.width;
      let height = img.height;

      // 최대 크기
      const MAX = 600;

      if (width > height) {

        if (width > MAX) {

          height *= MAX / width;
          width = MAX;

        }

      } else {

        if (height > MAX) {

          width *= MAX / height;
          height = MAX;

        }

      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      // JPG로 압축 저장
      fileBase64 = canvas.toDataURL(
        "image/webp",
        0.75
      );

    };

    img.src = reader.result;

  };

  reader.readAsDataURL(file);

};

// ===== 모달 =====
addBtn.onclick = () => modal.classList.remove("hidden");
function closeModal(){ modal.classList.add("hidden"); }

// ===== 저장 =====
saveBtn.onclick = async () => {
  const selectedAlbum =
  albumSelect.value ||
  albumNameInput.value;

const exists = items.some(i =>

  i.artist === artistInput.value &&
  i.album === selectedAlbum &&
  i.member === memberInput.value &&
  i.detail === detailInput.value

);

if(exists){

  alert("이미 있는 포카야!");

  return;

}
   const card = {

  id: Date.now(),
  order: items.length,

  name: nameInput.value,

  artist: artistInput.value,

  album:
albumSelect.value ||
albumNameInput.value ||
"기타",

  member:
    memberInput.value,

  type:
    sourceInput.value,

  detail:
    detailInput.value,

  img:
    fileBase64,

  selected:false,

  favorite:false,

  owned:true,

  createdAt:
    Date.now()

};

await saveCard(card);

  items = await getCards();

items.sort(
  (a,b) =>
  (a.order ?? 99999)
  -
  (b.order ?? 99999)
);
render();
closeModal();

};

// ===== 렌더 =====
function render(){
  cardList.innerHTML = "";

  let filtered = items.filter(i =>

    (currentGroup === "all" || i.artist === currentGroup) &&
    (currentType === "all" || i.type === currentType) &&
    (
        i.name +
        i.artist +
        i.member +
        i.album +
        i.detail +
        i.type
    )
    .toLowerCase()
    .includes(searchInput.value.toLowerCase())

);

  // 앨범별 묶기
const grouped = {};

filtered.forEach(i => {
  if (!grouped[i.album]) {
    grouped[i.album] = [];
  }

  grouped[i.album].push(i);
});
const orderedAlbums = [];

Object.keys(masterData).forEach(group => {

  Object.keys(masterData[group]).forEach(album => {

    if(grouped[album]){
      orderedAlbums.push(album);
    }

  });

});
// 앨범 렌더
orderedAlbums.forEach(albumName => {

  const section = document.createElement("div");
  section.className = "album-section";

  const albumItems = grouped[albumName] || [];

const total = albumItems.length;

const owned = albumItems.filter(
  item => item.selected
).length;

const percent =
  total === 0
    ? 0
    : Math.round(
        (owned / total) * 100
      );

const isComplete =
  total > 0 &&
  owned === total;

  section.innerHTML = `
  <div class="album-title ${isComplete ? "complete" : ""}">
    <h2>${albumName}</h2>
    <span>
      ${owned} / ${total}
      ${isComplete ? "🔥 100%" : ""}
    </span>
  </div>
<div class="progress-wrap">
  <div
    class="progress-bar"
    style="width:${percent}%"
  ></div>
</div>
  <div class="album-row"></div>
`;

  const row = section.querySelector(".album-row");
new Sortable(row, {

  animation:150,

  ghostClass:"dragging",

  onEnd: async ()=>{

    const cards = row.querySelectorAll(".card");

    for(let index=0; index<cards.length; index++){

      const id = Number(cards[index].dataset.id);

      const item = items.find(x => x.id === id);

      if(!item) continue;

      item.order = index;

      await saveCard(item);

    }

  }

});

  grouped[albumName].forEach(i => {

    const c = document.createElement("div");
    c.dataset.id = i.id;
    c.className = "card";

    if(i.selected){
      c.classList.add("selected");
    }

    c.innerHTML = `<img src="${i.img}">`;

    let clickTimer = null;

c.onclick = () => {
  if (deleteMode) {
    i.selected = !i.selected;
    updateDeleteCount();
    render();
    return;
  }

  // 더블클릭 판별용 딜레이
  if (clickTimer) return;

  clickTimer = setTimeout(async () => {

  // 화면에 있는 객체가 아니라
  // DB에서 다시 찾기
  const card = items.find(x => x.id === i.id);

  if (!card) return;

  card.selected = !card.selected;

  await saveCard(card);

  items = await getCards();

  items.sort(
    (a,b)=>
      (a.order ?? 99999) -
      (b.order ?? 99999)
  );

  render();

  clickTimer = null;

}, 120);
};

c.ondblclick = () => {
  if (deleteMode) return;

  clearTimeout(clickTimer);
  clickTimer = null;

  openFrame(i);
};

    row.appendChild(c);
  });

  cardList.appendChild(section);
});

renderGroupTabs();
renderTypeTabs();
updateProgress();
}

// ===== 그룹 =====
function renderTabs(){
  const g = document.getElementById("groupTabs");
  g.innerHTML = "";

  ["all", ...new Set(items.map(i=>i.artist))].forEach(x=>{
    const b = document.createElement("button");
    b.textContent = x === "all" ? "전체" : x;
    b.onclick = ()=>{ currentGroup = x; render(); };
    g.appendChild(b);
  });

  const t = document.getElementById("typeTabs");
  t.innerHTML = "";

  ["all","앨범","특전","럭드","팬키트","시즌그리팅","MD"].forEach(x=>{
    const b = document.createElement("button");
    b.textContent = x === "all" ? "전체" : x;
    b.onclick = ()=>{ currentType = x; render(); };
    t.appendChild(b);
  });
}

// ===== 프레임 =====
function openFrame(i){

  currentCard = i;

  frameImg.src = i.img;

  frame.classList.remove("hidden");

}
document
.getElementById("deleteCardBtn")
.onclick = async () => {

  if(!currentCard) return;

  if(!confirm("삭제할까?"))
    return;

  await deleteCard(currentCard.id);

items = await getCards();

items.sort(
  (a,b)=>
    (a.order ?? 99999) -
    (b.order ?? 99999)
);

frame.classList.add("hidden");

render();

};
document
.getElementById("closeFrameBtn")
.onclick = () => {

  frame.classList.add("hidden");

};
function renderGroupTabs(){
  const container = document.getElementById("groupTabs");
  if(!container) return;

  container.innerHTML = "";

  const groups = Object.keys(masterData);

  // 전체 버튼
  const allBtn = document.createElement("button");
  allBtn.textContent = "전체";
  allBtn.classList.add("tab-btn");

  allBtn.onclick = () => {
    currentGroup = "all";
    render();
  };

  container.appendChild(allBtn);

  // 그룹 버튼
  groups.forEach(group => {
    const btn = document.createElement("button");
    btn.textContent = group;
    btn.classList.add("tab-btn");

    btn.onclick = () => {
      currentGroup = group;
      render();
    };

    container.appendChild(btn);
  });
}

function renderTypeTabs(){
  const t = document.getElementById("typeTabs");
  if (!t) return;

  t.innerHTML = "";

  const types = ["all","앨범","특전","럭드","팬키트","시즌그리팅","MD"];

  types.forEach(x=>{
    const b = document.createElement("button");
    b.textContent = x === "all" ? "전체" : x;
    b.onclick = ()=>{ currentType = x; render(); };
    t.appendChild(b);
  });
}

function openAdmin(){
  document.getElementById("adminPanel").classList.remove("hidden");
  renderAdminOptions();
}

function closeAdmin(){
  document.getElementById("adminPanel").classList.add("hidden");
}
function addGroupUI(){
  const input = document.getElementById("newGroupInput");
  const name = input.value.trim();
  if(!name) return alert("그룹 입력");

  if(!masterData[name]){
    masterData[name] = {};
  }

  saveMaster();
  renderAdminOptions();
  renderGroupTabs();
renderGroupOptions();
  input.value = "";
}
function deleteGroup(){

  const group =
    document.getElementById(
      "groupDeleteSelect"
    ).value;

  if(!group) return;

  if(!confirm(`${group} 삭제할까?`))
    return;

  delete masterData[group];

  saveMaster();

  renderAdminOptions();
  renderGroupOptions();
  renderGroupTabs();

}
function addAlbumUI(){
  const group = document.getElementById("groupSelect").value;
  const name = document.getElementById("newAlbumInput").value.trim();

  if(!group || !name) return alert("값 입력");

  if(!masterData[group]) masterData[group] = {};

  masterData[group][name] = [];

  saveMaster();
  renderAdminOptions();
  artistInput.onchange();

  document.getElementById("newAlbumInput").value = "";
}
function deleteAlbum(){

  const group = groupSelect.value;

  const album =
    prompt("삭제할 앨범 이름");

  if(!group || !album) return;

  delete masterData[group][album];

  saveMaster();

  renderAdminOptions();

}
function addMemberUI(){
  const group = document.getElementById("groupSelect2").value;
  const album = document.getElementById("albumSelect2").value;
  const name = document.getElementById("newMemberInput").value.trim();

  if(!group || !album || !name) return alert("값 입력");

  if(!masterData[group]?.[album]) return;

  masterData[group][album].push(name);

  saveMaster();
  updateMemberOptions();

  document.getElementById("newMemberInput").value = "";
}
function deleteMember(){

  const group =
    groupSelect2.value;

  const album =
    albumSelect2.value;

  const member =
    prompt("삭제할 멤버 이름");

  if(!member) return;

  masterData[group][album] =
    masterData[group][album]
      .filter(x => x !== member);

  saveMaster();

  updateMemberOptions();

}
function renderAdminOptions(){
  const groups = Object.keys(masterData);

  const groupSelect = document.getElementById("groupSelect");
  const groupSelect2 = document.getElementById("groupSelect2");
  const groupDeleteSelect = document.getElementById("groupDeleteSelect");

  groupSelect.innerHTML = "";
groupSelect2.innerHTML = "";
groupDeleteSelect.innerHTML = "";

  groups.forEach(g=>{
    groupSelect.innerHTML += `<option value="${g}">${g}</option>`;
    groupSelect2.innerHTML += `<option value="${g}">${g}</option>`;
    groupDeleteSelect.innerHTML +=  `<option value="${g}">${g}</option>`;
  });

  updateAlbumSelect();
}

function updateAlbumSelect(){
  const g = document.getElementById("groupSelect2").value;

  const albumSelect2 = document.getElementById("albumSelect2");
  albumSelect2.innerHTML = "";

  if(!masterData[g]) return;

  Object.keys(masterData[g]).forEach(a=>{
    albumSelect2.innerHTML += `<option value="${a}">${a}</option>`;
  });
}
async function deleteSelected(){
  const selectedCount = items.filter(i => i.selected).length;

  if(selectedCount === 0){
    alert("선택된 포카가 없어");
    return;
  }

  if(!confirm(`선택된 ${selectedCount}개 삭제할까?`)) return;

  for (const item of items.filter(i => i.selected)) {
  await deleteCard(item.id);
}

items = await getCards();

items.forEach(i => i.selected = false);

updateDeleteCount();
render();
}
function toggleDeleteMode() {
  deleteMode = !deleteMode;

  document.body.classList.toggle("delete-mode", deleteMode);

  if (deleteMode) {
    deleteBar.classList.remove("hidden");
  } else {
    deleteBar.classList.add("hidden");

    // 선택 초기화
    items.forEach(i => i.selected = false);
  }

  updateDeleteCount();
  render();
}
function updateDeleteCount() {
  const count = items.filter(i => i.selected).length;
  deleteCount.textContent = `${count}개 선택됨`;
}
function renderGroupOptions() {
  artistInput.innerHTML = `<option value="">그룹 선택</option>`;

  const groups = Object.keys(masterData);

  groups.forEach(g => {
    const option = document.createElement("option");
    option.value = g;
    option.textContent = g;
    artistInput.appendChild(option);
  });
}
artistInput.onchange = () => {

  albumSelect.innerHTML =
    `<option value="">앨범 선택</option>`;

  const group = artistInput.value;

  if(!masterData[group]) return;

  Object.keys(masterData[group]).forEach(album => {

    albumSelect.innerHTML += `
      <option value="${album}">
        ${album}
      </option>
    `;

  });

};
albumSelect.onchange = () => {

  memberInput.innerHTML =
    `<option value="">멤버 선택</option>`;

  const group = artistInput.value;
  const album = albumSelect.value;

  const members =
    masterData[group]?.[album] || [];

  members.forEach(member => {

    memberInput.innerHTML += `
      <option value="${member}">
        ${member}
      </option>
    `;

  });

};
document.getElementById("groupSelect2").onchange = updateAlbumSelect;
artistInput.onchange = () => {

  const group = artistInput.value;

  albumSelect.innerHTML = "";
  memberInput.innerHTML = "";

  if(!masterData[group]) return;

  Object.keys(masterData[group]).forEach(album => {

    albumSelect.innerHTML += `
      <option value="${album}">
        ${album}
      </option>
    `;

  });

  updateMemberOptions();

};

albumSelect.onchange = updateMemberOptions;

function updateMemberOptions(){

  const group = artistInput.value;
  const album = albumSelect.value;

  memberInput.innerHTML = "";

  if(!masterData[group]?.[album]) return;

  masterData[group][album].forEach(member => {

    memberInput.innerHTML += `
      <option value="${member}">
        ${member}
      </option>
    `;

  });

}
// ===== 데이터 내보내기 =====
function exportData() {

  try {

    const backup = {
      version: 1,
      items: items || [],
      masterData: masterData || {}
    };

    const text = JSON.stringify(backup);

    const blob = new Blob(
      [text],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = "pocalist-backup.json";

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);

    alert("백업 완료!");

  } catch(err) {

    console.error(err);
    alert("백업 실패");

  }

}
// ===== 데이터 불러오기 =====
document
.getElementById("importFile")
.addEventListener("change", function(e){

  const file = e.target.files[0];

  if(!file){
    alert("파일 없음");
    return;
  }

  const reader = new FileReader();

  reader.onload = async function(event){

    try {

      const text = event.target.result;

      if(!text){
        alert("빈 파일");
        return;
      }

      const data = JSON.parse(text);

      if(typeof data !== "object"){
        alert("잘못된 데이터");
        return;
      }

      if(Array.isArray(data.items)){

  for(const card of data.items){
    await saveCard(card);
  }

}

items = await getCards();

      masterData =
        typeof data.masterData === "object"
        ? data.masterData
        : {};

      saveMaster();
      render();

      alert("불러오기 완료!");

    } catch(err){

      console.error(err);

      alert(
        "파일 오류\n\n" +
        err.message
      );

    }

  };

  reader.readAsText(file);

});

// ===== 초기 =====
async function init(){

  await openDB();

  items = await getCards();

  items.sort(
  (a,b) =>
  (a.order ?? 99999)
  -
  (b.order ?? 99999)
);

  render();

  renderGroupOptions();

  if(Object.keys(masterData).length){

    artistInput.value =
      Object.keys(masterData)[0];

    artistInput.onchange();

  }

}
searchInput.addEventListener("input", () => {
  render();
});
function updateProgress(){

    let list = items;

    if(currentGroup !== "all"){
        list = list.filter(i => i.artist === currentGroup);
    }

    if(currentType !== "all"){
        list = list.filter(i => i.type === currentType);
    }

    const total = list.length;
    const owned = list.filter(i => i.selected).length;

    const percent =
        total === 0
        ? 0
        : Math.round((owned / total) * 100);

    document.getElementById("progressText").textContent =
        `${owned} / ${total} (${percent}%)`;

}
async function compressAllImages(){

  if(!confirm("모든 포카 이미지를 압축할까?\n한 번만 하면 돼!"))
    return;

  for(const card of items){

    if(!card.img) continue;

    await new Promise(resolve=>{

      const img = new Image();

      img.onload = async ()=>{

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        let w = img.width;
        let h = img.height;

        const MAX = 600;

        if(w > h){

          if(w > MAX){

            h *= MAX / w;
            w = MAX;

          }

        }else{

          if(h > MAX){

            w *= MAX / h;
            h = MAX;

          }

        }

        canvas.width = w;
        canvas.height = h;

        ctx.drawImage(img,0,0,w,h);

        card.img = canvas.toDataURL(
          "image/webp",
          0.75
        );

        await saveCard(card);

        resolve();

      };

      img.src = card.img;

    });

  }

  items = await getCards();

  render();

  alert("압축 완료!");
}

init();