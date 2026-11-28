const STORAGE_KEY = "contactHubContacts";

let contacts = loadContacts();
let currentFilter = "all";
let editingId = null;
let selectedPhoto = "";

const $ = (id) => document.getElementById(id);
const modal = $("contactModal");
const form = $("contactForm");

function loadContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

function makeId() {
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "?";
}

function avatarMarkup(contact, mini = false) {
  const cls = mini ? "mini-contact-avatar" : "contact-avatar";
  return `<div class="${cls}">${contact.photo ? `<img src="${contact.photo}" alt="">` : escapeHTML(initials(contact.name))}</div>`;
}

function render() {
  $("totalCount").textContent = contacts.length;
  $("favoriteCount").textContent = contacts.filter(c => c.favorite).length;
  $("emergencyCount").textContent = contacts.filter(c => c.emergency).length;
  $("subtitle").textContent = `Manage and organize your ${contacts.length} contacts`;

  const query = $("searchInput").value.trim().toLowerCase();
  $("clearSearch").hidden = !query;

  let visible = contacts.filter(c => {
    const matchesSearch = [c.name, c.phone, c.email].some(value => (value || "").toLowerCase().includes(query));
    const matchesFilter = currentFilter === "all" ||
      (currentFilter === "favorites" && c.favorite) ||
      (currentFilter === "emergency" && c.emergency);
    return matchesSearch && matchesFilter;
  });

  visible.sort((a, b) => a.name.localeCompare(b.name));
  $("contactsGrid").innerHTML = visible.map(contactCard).join("");
  $("emptyState").style.display = visible.length ? "none" : "block";
  $("emptyState").querySelector("h3").textContent = contacts.length ? "No contacts found" : "No contacts found";
  $("emptyState").querySelector("p").textContent = contacts.length
    ? "Try another search or filter"
    : "Click “Add Contact” to get started";
  $("emptyState").querySelector(".btn").style.display = contacts.length ? "none" : "inline-flex";

  renderSideList("favoritesList", contacts.filter(c => c.favorite), "No favorites yet");
  renderSideList("emergencyList", contacts.filter(c => c.emergency), "No emergency contacts");
}

function contactCard(c) {
  const phoneHref = `tel:${(c.phone || "").replace(/[^\d+*#,;]/g, "")}`;
  const emailHref = `mailto:${(c.email || "").trim()}`;
  return `
    <article class="contact-card">
      <div class="contact-top">
        ${avatarMarkup(c)}
        <div class="contact-info">
          <h3>${escapeHTML(c.name)}</h3>
          <p>${escapeHTML(c.group || "No group")}</p>
          <div class="contact-badges">
            ${c.favorite ? '<span class="badge favorite"><i class="fa-solid fa-star"></i> Favorite</span>' : ""}
            ${c.emergency ? '<span class="badge emergency"><i class="fa-solid fa-heart-pulse"></i> Emergency</span>' : ""}
          </div>
        </div>
      </div>
      <div class="contact-details">
        <div class="detail-line"><i class="fa-solid fa-phone"></i><span>${escapeHTML(c.phone)}</span></div>
        ${c.email ? `<div class="detail-line"><i class="fa-solid fa-envelope"></i><span>${escapeHTML(c.email)}</span></div>` : ""}
        ${c.address ? `<div class="detail-line"><i class="fa-solid fa-location-dot"></i><span>${escapeHTML(c.address)}</span></div>` : ""}
      </div>
      <div class="contact-actions">
        <div class="action-left">
          <a class="action-btn" href="${escapeHTML(phoneHref)}" aria-label="Call ${escapeHTML(c.name)}" title="Call"><i class="fa-solid fa-phone"></i></a>
          ${c.email ? `<a class="action-btn" href="${escapeHTML(emailHref)}" aria-label="Email ${escapeHTML(c.name)}" title="Email" rel="nofollow"><i class="fa-solid fa-envelope"></i></a>` : ""}
        </div>
        <div class="action-right">
          <button class="action-btn ${c.favorite ? "starred" : ""}" data-action="favorite" data-id="${escapeHTML(c.id)}" title="${c.favorite ? "Remove from favorites" : "Add to favorites"}"><i class="fa-solid fa-star"></i></button>
          <button class="action-btn" data-action="edit" data-id="${escapeHTML(c.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="action-btn danger" data-action="delete" data-id="${escapeHTML(c.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
    </article>`;
}

function renderSideList(elementId, list, emptyText) {
  const element = $(elementId);
  if (!list.length) {
    element.innerHTML = `<p class="side-empty">${emptyText}</p>`;
    return;
  }
  element.innerHTML = list.slice(0, 5).map(c => `
    <div class="mini-contact">
      ${avatarMarkup(c, true)}
      <div><strong>${escapeHTML(c.name)}</strong><span>${escapeHTML(c.phone)}</span></div>
    </div>`).join("");
}

function openModal(contact = null) {
  form.reset();
  clearErrors();
  editingId = contact ? contact.id : null;
  selectedPhoto = contact?.photo || "";
  $("modalTitle").textContent = contact ? "Update Contact" : "Add New Contact";
  $("saveContactBtn").innerHTML = contact
    ? '<i class="fa-solid fa-check"></i> Update Contact'
    : '<i class="fa-solid fa-check"></i> Save Contact';

  if (contact) {
    $("fullName").value = contact.name || "";
    $("phone").value = contact.phone || "";
    $("email").value = contact.email || "";
    $("address").value = contact.address || "";
    $("group").value = contact.group || "";
    $("notes").value = contact.notes || "";
    $("isFavorite").checked = !!contact.favorite;
    $("isEmergency").checked = !!contact.emergency;
  }
  updatePhotoPreview();
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  setTimeout(() => $("fullName").focus(), 50);
}

function closeModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  form.reset();
  selectedPhoto = "";
  editingId = null;
  updatePhotoPreview();
  clearErrors();
}

function updatePhotoPreview() {
  $("photoPreview").innerHTML = selectedPhoto
    ? `<img src="${selectedPhoto}" alt="Contact photo">`
    : '<i class="fa-solid fa-user"></i>';
}

function clearErrors() {
  ["nameError", "phoneError", "emailError"].forEach(id => $(id).textContent = "");
  ["fullName", "phone", "email"].forEach(id => $(id).classList.remove("invalid"));
}

function validateForm() {
  clearErrors();
  let valid = true;
  const name = $("fullName").value.trim();
  const phone = $("phone").value.trim();
  const email = $("email").value.trim();
  const phonePattern = /^\+?[0-9\s\-()]{7,20}$/;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (name.length < 2) {
    $("nameError").textContent = "Please enter a name (at least 2 characters).";
    $("fullName").classList.add("invalid");
    valid = false;
  }
  if (!phonePattern.test(phone) || phone.replace(/\D/g, "").length < 7) {
    $("phoneError").textContent = "Enter a valid phone number (at least 7 digits).";
    $("phone").classList.add("invalid");
    valid = false;
  }
  if (email && !emailPattern.test(email)) {
    $("emailError").textContent = "Enter a valid email address.";
    $("email").classList.add("invalid");
    valid = false;
  }
  const duplicate = contacts.find(c => c.phone.replace(/\D/g, "") === phone.replace(/\D/g, "") && c.id !== editingId);
  if (duplicate) {
    $("phoneError").textContent = "This phone number already exists.";
    $("phone").classList.add("invalid");
    valid = false;
  }
  return valid;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateForm()) {
    const firstInvalid = document.querySelector(".form-group input.invalid");
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  const wasEditing = Boolean(editingId);
  const contactData = {
    id: editingId || makeId(),
    name: $("fullName").value.trim(),
    phone: $("phone").value.trim(),
    email: $("email").value.trim(),
    address: $("address").value.trim(),
    group: $("group").value,
    notes: $("notes").value.trim(),
    favorite: $("isFavorite").checked,
    emergency: $("isEmergency").checked,
    photo: selectedPhoto
  };

  if (editingId) {
    contacts = contacts.map(c => c.id === editingId ? contactData : c);
  } else {
    contacts.push(contactData);
  }
  saveContacts();
  closeModal();
  render();
  await Swal.fire({
    icon: "success",
    title: wasEditing ? "Contact updated!" : "Contact added!",
    text: wasEditing ? "Your contact has been updated successfully." : "The new contact has been saved.",
    timer: 1600,
    showConfirmButton: false
  });
});

$("contactsGrid").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  const contact = contacts.find(c => c.id === id);
  if (!contact) return;

  if (action === "favorite") {
    contact.favorite = !contact.favorite;
    saveContacts();
    render();
    return;
  }
  if (action === "edit") {
    openModal(contact);
    return;
  }
  if (action === "delete") {
    const result = await Swal.fire({
      title: "Delete contact?",
      text: `Are you sure you want to delete ${contact.name}? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e83b5b",
      cancelButtonColor: "#8993a5",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      reverseButtons: true
    });
    if (result.isConfirmed) {
      contacts = contacts.filter(c => c.id !== id);
      saveContacts();
      render();
      Swal.fire({ icon: "success", title: "Deleted!", text: "The contact has been deleted.", timer: 1400, showConfirmButton: false });
    }
  }
});

$("addContactBtn").addEventListener("click", () => openModal());
$("emptyAddBtn").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && modal.classList.contains("show")) closeModal(); });

$("searchInput").addEventListener("input", render);
$("clearSearch").addEventListener("click", () => { $("searchInput").value = ""; render(); $("searchInput").focus(); });

document.querySelectorAll(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach(chip => chip.classList.toggle("active", chip === button));
    render();
  });
});

$("photoInput").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    Swal.fire({ icon: "error", title: "Invalid file", text: "Please choose an image file." });
    event.target.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    Swal.fire({ icon: "warning", title: "Image is too large", text: "Please choose an image smaller than 2 MB." });
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => { selectedPhoto = reader.result; updatePhotoPreview(); };
  reader.readAsDataURL(file);
});

render();