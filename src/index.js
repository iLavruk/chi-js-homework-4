const API_URL = "https://rickandmortyapi.com/api/character";

const itemsEl = document.getElementById("items");
const loadingEl = document.getElementById("loading");

// modal
const modalEl = document.getElementById("modal");
const modalDialogEl = document.getElementById("modalDialog");
const modalContentEl = document.getElementById("modalContent");
const modalCloseBtn = document.getElementById("modalCloseBtn");

let nextUrl = API_URL;
let isFetchingList = false;
let isModalFetching = false;

const SCROLL_OFFSET = 250;

function setListLoading(isLoading) {
    loadingEl.style.display = isLoading ? "block" : "none";
}


function renderList(items, { append = false } = {}) {
    const html = items
        .map(
            (item) => `
        <div class="row" data-id="${item.id}">
          <img class="avatar" src="${item.image}" alt="${item.name}" />
          <div class="meta">
            <div class="name">name: ${item.name}</div>
            <div class="status" data-status="${item.status}">
              status: ${item.status}
            </div>
          </div>
        </div>
      `
        )
        .join("");

    if (append) itemsEl.insertAdjacentHTML("beforeend", html);
    else itemsEl.innerHTML = html;
}

/* === MODAL === */

function openModal() {
    modalEl.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalEl.classList.remove("open");
    modalContentEl.innerHTML = "";
    document.body.style.overflow = "";
}

function renderModalLoading() {
    modalContentEl.innerHTML = `<div class="loading">Loading…</div>`;
}

function renderModal(character) {
    modalContentEl.innerHTML = `
    <img class="modal-avatar" src="${character.image}" alt="${character.name}" />
    <div class="modal-name">${character.name}</div>
    <div class="modal-status" data-status="${character.status}">
      status: ${character.status}
    </div>
  `;
}

async function loadCharacterById(id) {
    const res = await fetch(`${API_URL}/${id}`);
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
    return res.json();
}

/* === LIST === */

async function loadNextPage() {
    if (!nextUrl || isFetchingList) return;

    isFetchingList = true;
    setListLoading(true);

    try {
        const res = await fetch(nextUrl);
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);

        const data = await res.json();
        renderList(data.results, { append: true });
        nextUrl = data.info.next;
    } catch (error) {
        itemsEl.insertAdjacentHTML(
            "beforeend",
            `<div class="error">Error: ${error.message}</div>`
        );
        nextUrl = null;
    } finally {
        setListLoading(false);
        isFetchingList = false;
    }
}

/* === EVENT DELEGATION === */

itemsEl.addEventListener("click", async (event) => {
    const cardEl = event.target.closest(".row");
    if (!cardEl || !itemsEl.contains(cardEl)) return;

    event.stopPropagation();

    const id = cardEl.dataset.id;
    if (!id || isModalFetching) return;

    isModalFetching = true;
    openModal();
    renderModalLoading();

    try {
        const character = await loadCharacterById(id);
        renderModal(character);
    } catch (err) {
        modalContentEl.innerHTML = `<div class="error">Error: ${err.message
            }</div>`;
    } finally {
        isModalFetching = false;
    }
});

// close by button
modalCloseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal();
});

modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeModal();
});

modalDialogEl.addEventListener("click", (e) => e.stopPropagation());

/* === SCROLL === */

function isNearBottom() {
    const scrollBottom = window.innerHeight + window.scrollY;
    const docHeight = document.documentElement.scrollHeight;

    return scrollBottom >= docHeight - SCROLL_OFFSET;
}

let scrollTimer = null;

window.addEventListener("scroll", () => {

    if (modalEl.classList.contains("open")) return;

    if (scrollTimer) return;
    scrollTimer = setTimeout(() => {
        scrollTimer = null;
        if (isNearBottom()) loadNextPage();
    }, 150);
});

window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl.classList.contains("open")) closeModal();
});

loadNextPage();
