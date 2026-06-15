/* =====================================================
   STUDENT MANAGEMENT SYSTEM — FRONTEND LOGIC
===================================================== */

const API_URL = "/api/students";

const form = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");

const tbody = document.getElementById("studentsBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const toast = document.getElementById("toast");

const rollNumberEl = document.getElementById("rollNumber");
const nameEl = document.getElementById("name");
const courseEl = document.getElementById("course");
const semesterEl = document.getElementById("semester");
const emailEl = document.getElementById("email");
const phoneEl = document.getElementById("phone");
const dobEl = document.getElementById("dob");
const addressEl = document.getElementById("address");

document.addEventListener("DOMContentLoaded", () => {
  loadStudents();
  loadStats();
});

// ===== ADD / UPDATE =====
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    roll_number: rollNumberEl.value.trim(),
    name: nameEl.value.trim(),
    course: courseEl.value.trim(),
    semester: semesterEl.value ? parseInt(semesterEl.value, 10) : null,
    email: emailEl.value.trim(),
    phone: phoneEl.value.trim(),
    dob: dobEl.value,
    address: addressEl.value.trim(),
  };

  const editingId = studentIdInput.value;

  try {
    let response;
    if (editingId) {
      response = await fetch(`${API_URL}/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    const result = await response.json();

    if (!response.ok) {
      showToast(result.error || "Kuch error aa gaya", "error");
      return;
    }

    showToast(
      editingId ? "Student update ho gaya ✓" : "Naya student add ho gaya ✓",
      "success"
    );
    resetForm();
    loadStudents(searchInput.value.trim());
    loadStats();
  } catch (err) {
    showToast("Server se connect nahi ho paaya", "error");
  }
});

cancelBtn.addEventListener("click", resetForm);

function resetForm() {
  form.reset();
  studentIdInput.value = "";
  formTitle.textContent = "Naya Student Jodein";
  submitBtn.textContent = "Save Student";
  cancelBtn.hidden = true;
}

// ===== SEARCH (debounced) =====
let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    loadStudents(searchInput.value.trim());
  }, 300);
});

// ===== LOAD LIST =====
async function loadStudents(search = "") {
  try {
    const url = search ? `${API_URL}?search=${encodeURIComponent(search)}` : API_URL;
    const response = await fetch(url);
    const students = await response.json();
    renderStudents(students);
  } catch (err) {
    showToast("Students load nahi ho paaye", "error");
  }
}

function renderStudents(students) {
  tbody.innerHTML = "";

  if (!students.length) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  students.forEach((s) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td><span class="roll-badge">${escapeHtml(s.roll_number)}</span></td>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.course || "-")}</td>
      <td>${s.semester ?? "-"}</td>
      <td>${escapeHtml(s.email || "-")}</td>
      <td>${escapeHtml(s.phone || "-")}</td>
      <td class="actions">
        <button class="icon-btn edit-btn" data-id="${s.id}" title="Edit">✎</button>
        <button class="icon-btn delete-btn" data-id="${s.id}" title="Delete">🗑</button>
      </td>
    `;

    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => editStudent(btn.dataset.id));
  });
  tbody.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => deleteStudent(btn.dataset.id));
  });
}

// ===== EDIT =====
async function editStudent(id) {
  try {
    const response = await fetch(`${API_URL}/${id}`);
    if (!response.ok) {
      showToast("Student data nahi mila", "error");
      return;
    }
    const s = await response.json();

    studentIdInput.value = s.id;
    rollNumberEl.value = s.roll_number || "";
    nameEl.value = s.name || "";
    courseEl.value = s.course || "";
    semesterEl.value = s.semester || "";
    emailEl.value = s.email || "";
    phoneEl.value = s.phone || "";
    dobEl.value = s.dob || "";
    addressEl.value = s.address || "";

    formTitle.textContent = "Student Edit Karein";
    submitBtn.textContent = "Update Student";
    cancelBtn.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    showToast("Student data load nahi hua", "error");
  }
}

// ===== DELETE =====
async function deleteStudent(id) {
  const confirmed = confirm("Kya aap is student ko delete karna chahte hain?");
  if (!confirmed) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    const result = await response.json();

    if (!response.ok) {
      showToast(result.error || "Delete nahi ho paaya", "error");
      return;
    }

    showToast("Student delete ho gaya ✓", "success");

    if (studentIdInput.value === String(id)) {
      resetForm();
    }

    loadStudents(searchInput.value.trim());
    loadStats();
  } catch (err) {
    showToast("Server error", "error");
  }
}

// ===== STATS =====
async function loadStats() {
  try {
    const response = await fetch("/api/stats");
    const stats = await response.json();

    document.getElementById("statTotal").textContent = stats.total_students;
    document.getElementById("statCourses").textContent = stats.total_courses;
    document.getElementById("statSemester").textContent = stats.avg_semester;
  } catch (err) {
    console.error("Stats load error:", err);
  }
}

// ===== HELPERS =====
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

let toastTimer;
function showToast(message, type = "success") {
  toast.textContent = message;
  toast.className = type === "error" ? "toast toast-error" : "toast";
  toast.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}