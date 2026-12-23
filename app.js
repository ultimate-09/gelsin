const listings = [
  {
    id: "TR-101",
    scope: "ulusal",
    title: "İzmir'den Ankara'ya kitap ve küçük ev aleti",
    from: "İzmir, Türkiye",
    to: "Ankara, Türkiye",
    traveler: "Emre K.",
    initials: "EK",
    rating: "4.9",
    verified: true,
    vehicle: "Özel araç",
    date: "26 Ara 2026",
    dateValue: "2026-12-26",
    capacity: "15 kg bagaj alanı",
    reward: 650,
    currency: "₺",
    status: "in_transit",
  },
  {
    id: "INT-204",
    scope: "uluslararasi",
    title: "Berlin'den kulaklık ve kahve çekirdeği",
    from: "Berlin, Almanya",
    to: "İstanbul, Türkiye",
    traveler: "Selin Y.",
    initials: "SY",
    rating: "5.0",
    verified: true,
    vehicle: "Uçak",
    date: "29 Ara 2026",
    dateValue: "2026-12-29",
    capacity: "4 kg kabin bagajı",
    reward: 45,
    currency: "€",
    status: "purchased",
  },
  {
    id: "TR-105",
    scope: "ulusal",
    title: "Gaziantep'ten özel paketli yöresel lezzetler",
    from: "Gaziantep, Türkiye",
    to: "Didim, Aydın",
    traveler: "Burak T.",
    initials: "BT",
    rating: "4.8",
    verified: true,
    vehicle: "Otobüs",
    date: "24 Ara 2026",
    dateValue: "2026-12-24",
    capacity: "8 kg bagaj alanı",
    reward: 400,
    currency: "₺",
    status: "accepted",
  },
  {
    id: "INT-212",
    scope: "uluslararasi",
    title: "Amsterdam'dan plak koleksiyonu",
    from: "Amsterdam, Hollanda",
    to: "İzmir, Türkiye",
    traveler: "Derya A.",
    initials: "DA",
    rating: "4.9",
    verified: true,
    vehicle: "Uçak",
    date: "02 Oca 2027",
    dateValue: "2027-01-02",
    capacity: "6 kg bagaj alanı",
    reward: 55,
    currency: "€",
    status: "accepted",
  },
];

const trackingSteps = [
  { key: "accepted", title: "Eşleşme sağlandı", detail: "İlan ve gezgin eşleşti." },
  { key: "purchased", title: "Eşya teslim alındı", detail: "Eşya gezgine ulaştırıldı." },
  { key: "in_transit", title: "Yolculuk başladı", detail: "Eşya varış noktasına doğru yolda." },
  { key: "delivered", title: "Teslim edildi", detail: "Eşya alıcısına ulaştı." },
];

const initialMessages = {
  "TR-101": [
    { sender: "theirs", text: "Merhaba! İzmir'den Ankara'ya cuma sabahı yola çıkıyorum. Nasıl yardımcı olabilirim?" },
    { sender: "mine", text: "Merhaba, paketim küçük bir koli. Bagaja sığacağını düşünüyorum." },
  ],
  "INT-204": [
    { sender: "theirs", text: "Selam! Berlin'den İstanbul'a 29 Aralık'ta uçuyorum, 4 kg boş alanım var." },
  ],
};

const state = {
  filter: "all",
  query: "",
  selectedKind: "request",
  chats: Object.fromEntries(Object.entries(initialMessages).map(([id, messages]) => [id, [...messages]])),
  activeChat: null,
  activeTracking: null,
  sortNewestFirst: true,
};

const statusIndex = Object.fromEntries(trackingSteps.map((step, index) => [step.key, index]));
const grid = document.querySelector("#listing-grid");
const emptyState = document.querySelector("#empty-state");
const createModal = document.querySelector("#create-modal");
const trackingModal = document.querySelector("#tracking-modal");
const chatDrawer = document.querySelector("#chat-drawer");
let toastTimer;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function displayedListings() {
  const query = state.query.trim().toLocaleLowerCase("tr");
  return listings.filter((listing) => {
    const matchesScope = state.filter === "all" || listing.scope === state.filter;
    const text = `${listing.title} ${listing.from} ${listing.to}`.toLocaleLowerCase("tr");
    return matchesScope && (!query || text.includes(query));
  });
}

function renderListings() {
  const visible = displayedListings().sort((first, second) => state.sortNewestFirst
    ? second.dateValue.localeCompare(first.dateValue)
    : first.dateValue.localeCompare(second.dateValue));
  document.querySelector("#count-all").textContent = listings.length;
  document.querySelector("#route-count").textContent = `${visible.length} rota`;
  document.querySelector("#results-label").textContent = state.query
    ? `"${state.query}" için sonuçlar`
    : state.filter === "all" ? "Öne çıkan ilanlar" : state.filter === "ulusal" ? "Ulusal ilanlar" : "Uluslararası ilanlar";
  grid.innerHTML = visible.map((item) => {
    const isInternational = item.scope === "uluslararasi";
    return `
      <article class="listing-card" data-listing-id="${escapeHTML(item.id)}">
        <div class="card-top">
          <span class="scope-badge ${isInternational ? "international" : ""}">${isInternational ? "🌍 Uluslararası" : "🇹🇷 Ulusal"}</span>
          <span class="card-date">${escapeHTML(item.date)}</span>
        </div>
        <h3>${escapeHTML(item.title)}</h3>
        <div class="route-pair">
          <div class="route-marker" aria-hidden="true"><i></i><span></span><i></i></div>
          <div class="route-names"><span>${escapeHTML(item.from)}</span><span>${escapeHTML(item.to)}</span></div>
        </div>
        <div class="card-divider"></div>
        <div class="traveler-row">
          <div class="traveler-info"><span class="traveler-avatar">${escapeHTML(item.initials)}</span><span class="traveler-text"><b>${escapeHTML(item.traveler)}${item.verified ? ' <span aria-label="Doğrulanmış profil">✓</span>' : ""}</b><small>${escapeHTML(item.vehicle)}</small></span></div>
          <span class="traveler-rating">★ ${escapeHTML(item.rating)}</span>
        </div>
        <div class="capacity-row"><span>${escapeHTML(item.capacity)}</span><span>${item.status === "in_transit" ? "Yolculukta" : item.status === "purchased" ? "Eşya alındı" : "Eşleşmeye açık"}</span></div>
        <div class="card-bottom">
          <span><span class="reward-label">Ödül</span><b class="reward-value">${escapeHTML(item.currency)}${escapeHTML(item.reward)}</b></span>
          <span class="card-actions">
            <button class="card-action" data-action="chat" data-id="${escapeHTML(item.id)}" type="button">Mesaj at</button>
            <button class="card-action track" data-action="track" data-id="${escapeHTML(item.id)}" type="button">Takip et</button>
          </span>
        </div>
      </article>`;
  }).join("");
  grid.classList.toggle("hidden", visible.length === 0);
  emptyState.classList.toggle("hidden", visible.length !== 0);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add("hidden"), 2800);
}

function setModalOpen(modal, open) {
  modal.classList.toggle("hidden", !open);
  document.body.style.overflow = open ? "hidden" : "";
  if (open) modal.querySelector("button, input")?.focus();
}

function openCreateModal() {
  document.querySelector("#form-error").classList.add("hidden");
  setModalOpen(createModal, true);
}

function openChat(id) {
  const listing = listings.find((item) => item.id === id);
  if (!listing) return;
  state.activeChat = listing.id;
  document.querySelector("#chat-avatar").textContent = listing.initials;
  document.querySelector("#chat-name").textContent = listing.traveler;
  document.querySelector("#chat-route").textContent = `${listing.from} → ${listing.to}`;
  renderMessages();
  chatDrawer.classList.remove("hidden");
  document.querySelector("#chat-input").focus();
}

function renderMessages() {
  const container = document.querySelector("#chat-messages");
  const messages = state.chats[state.activeChat] || [];
  container.innerHTML = `<span class="chat-time">Bugün</span>${messages.map((message) => `
    <div class="chat-bubble ${message.sender === "mine" ? "mine" : "theirs"}">${escapeHTML(message.text)}</div>`).join("")}`;
  container.scrollTop = container.scrollHeight;
}

function openTracking(id) {
  const listing = listings.find((item) => item.id === id);
  if (!listing) return;
  state.activeTracking = listing.id;
  document.querySelector("#tracking-title").textContent = listing.title;
  document.querySelector("#tracking-from").textContent = listing.from.split(",")[0];
  document.querySelector("#tracking-to").textContent = listing.to.split(",")[0];
  document.querySelector("#tracking-reward").textContent = `${listing.currency}${listing.reward}`;
  const currentIndex = statusIndex[listing.status] ?? 0;
  document.querySelector("#tracking-steps").innerHTML = trackingSteps.map((step, index) => {
    const done = index <= currentIndex;
    return `<div class="tracking-step ${done ? "done" : ""}">
      <span class="step-icon">${done ? "✓" : index + 1}</span>
      ${index < trackingSteps.length - 1 ? `<span class="step-connector"></span>` : ""}
      <span class="step-copy"><b>${step.title}</b><small>${step.detail}</small></span>
    </div>`;
  }).join("");
  setModalOpen(trackingModal, true);
}

function updateFee() {
  const reward = Number(document.querySelector('[name="reward"]').value);
  const fee = Math.round((Number.isFinite(reward) ? reward : 0) * 0.08);
  document.querySelector("#fee-amount").textContent = `₺${fee}`;
}

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((tab) => tab.classList.toggle("active", tab === button));
    renderListings();
  });
});

document.querySelector("#search-input").addEventListener("input", (event) => {
  state.query = event.target.value;
  renderListings();
});

document.querySelectorAll("[data-open-create]").forEach((button) => button.addEventListener("click", openCreateModal));
document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", () => {
    setModalOpen(createModal, false);
    setModalOpen(trackingModal, false);
  });
});

[createModal, trackingModal].forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) setModalOpen(modal, false);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setModalOpen(createModal, false);
    setModalOpen(trackingModal, false);
    chatDrawer.classList.add("hidden");
    document.body.style.overflow = "";
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#search-input").focus();
  }
});

document.querySelectorAll("[data-kind]").forEach((button) => {
  button.addEventListener("click", () => {
    state.selectedKind = button.dataset.kind;
    document.querySelectorAll("[data-kind]").forEach((kind) => kind.classList.toggle("active", kind === button));
    document.querySelector("#create-title").textContent = state.selectedKind === "trip" ? "Yolculuğunu paylaş" : "Yeni ilan oluştur";
    document.querySelector('[name="title"]').placeholder = state.selectedKind === "trip"
      ? "Örn. İzmir'den Ankara'ya özel araçla gidiyorum"
      : "Neyi göndermek veya taşımak istiyorsun?";
  });
});

document.querySelector('[name="reward"]').addEventListener("input", updateFee);
document.querySelector("#create-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const from = String(data.get("from")).trim();
  const to = String(data.get("to")).trim();
  const title = String(data.get("title")).trim();
  const reward = Number(data.get("reward"));
  const error = document.querySelector("#form-error");
  if (!from || !to || !title || !data.get("date") || !Number.isFinite(reward) || reward < 0) {
    error.textContent = "Lütfen tüm alanları kontrol edip tekrar deneyin.";
    error.classList.remove("hidden");
    return;
  }
  const scope = String(data.get("scope"));
  const initials = "S";
  listings.unshift({
    id: `TG-${Date.now().toString().slice(-6)}`,
    scope,
    title,
    from,
    to,
    traveler: "Sen",
    initials,
    rating: "Yeni",
    verified: false,
    vehicle: state.selectedKind === "trip" ? "Paylaşılan rota" : "Eşya talebi",
    date: new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${data.get("date")}T12:00:00`)),
    dateValue: String(data.get("date")),
    capacity: state.selectedKind === "trip" ? "Boş alan mevcut" : "Eşleşme bekleniyor",
    reward,
    currency: "₺",
    status: "accepted",
  });
  state.filter = "all";
  state.query = "";
  document.querySelector("#search-input").value = "";
  document.querySelectorAll("[data-filter]").forEach((tab) => tab.classList.toggle("active", tab.dataset.filter === "all"));
  renderListings();
  form.reset();
  updateFee();
  setModalOpen(createModal, false);
  showToast("İlanın eklendi. Bu prototipte yalnızca geçici olarak saklanır.");
  document.querySelector("#ilanlar").scrollIntoView({ behavior: "smooth" });
});

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "chat") openChat(button.dataset.id);
  if (button.dataset.action === "track") openTracking(button.dataset.id);
});

document.querySelector("#close-chat").addEventListener("click", () => chatDrawer.classList.add("hidden"));
document.querySelector("#chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#chat-input");
  const message = input.value.trim();
  if (!message || !state.activeChat) return;
  if (!state.chats[state.activeChat]) state.chats[state.activeChat] = [];
  state.chats[state.activeChat].push({ sender: "mine", text: message });
  input.value = "";
  renderMessages();
});

document.querySelector("#sort-button").addEventListener("click", (event) => {
  state.sortNewestFirst = !state.sortNewestFirst;
  event.currentTarget.innerHTML = `${state.sortNewestFirst ? "En yeni" : "En eski"} <span aria-hidden="true">⌄</span>`;
  renderListings();
});

document.querySelector("#login-button").addEventListener("click", () => showToast("Üyelik ve giriş bu prototipte etkin değil."));
let mapScale = 1;
const miniMap = document.querySelector(".mini-map svg");
document.querySelectorAll(".map-zoom button").forEach((button, index) => {
  button.addEventListener("click", () => {
    mapScale = Math.min(1.35, Math.max(1, mapScale + (index === 0 ? 0.1 : -0.1)));
    miniMap.style.transform = `scale(${mapScale})`;
  });
});

renderListings();
