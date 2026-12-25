import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, collection, getDocs, addDoc, deleteDoc, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCn2V0yyG3Ped0lFhRgn45F5vh9AG1uJMY",
  authDomain: "itu-learn.firebaseapp.com",
  projectId: "itu-learn",
  storageBucket: "itu-learn.firebasestorage.app",
  messagingSenderId: "1038592226390",
  appId: "1:1038592226390:web:a07a278479c28b6c8b77f7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
console.log("Firebase connected successfully!");

let currentUser = null;
let courses = [];
let assignments = [];

const $ = (id) => document.getElementById(id);
const authScreen = $("auth-screen");
const appContainer = $("app-container");
const loginForm = $("login-form");
const registerForm = $("register-form");

function showAuthMessage(id, message, isError = true) {
  const el = $(id);
  el.textContent = message;
  el.classList.toggle("success-message", !isError);
}

$("show-login").addEventListener("click", () => {
  loginForm.hidden = false;
  registerForm.hidden = true;
  $("show-login").classList.add("active");
  $("show-register").classList.remove("active");
});
$("show-register").addEventListener("click", () => {
  loginForm.hidden = true;
  registerForm.hidden = false;
  $("show-register").classList.add("active");
  $("show-login").classList.remove("active");
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("register-name").value.trim();
  const email = $("register-email").value.trim();
  const password = $("register-password").value;
  try {
    showAuthMessage("register-message", "Creating your account...", false);
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    showAuthMessage("register-message", "Account created successfully!", false);
  } catch (error) {
    showAuthMessage("register-message", friendlyAuthError(error));
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    showAuthMessage("login-message", "Signing in...", false);
    await signInWithEmailAndPassword(auth, $("login-email").value.trim(), $("login-password").value);
  } catch (error) {
    showAuthMessage("login-message", friendlyAuthError(error));
  }
});

function friendlyAuthError(error) {
  const messages = {
    "auth/email-already-in-use": "This email already has an account. Please log in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must contain at least 6 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account found. Please register first.",
    "auth/wrong-password": "Email or password is incorrect."
  };
  return messages[error.code] || error.message || "Something went wrong. Please try again.";
}

function userCollection(name) {
  return collection(db, "users", currentUser.uid, name);
}

async function loadUserData() {
  const [courseSnapshot, assignmentSnapshot] = await Promise.all([
    getDocs(userCollection("courses")),
    getDocs(userCollection("assignments"))
  ]);
  courses = courseSnapshot.docs.map((item) => ({ ...item.data(), firestoreId: item.id }));
  assignments = assignmentSnapshot.docs.map((item) => ({ ...item.data(), firestoreId: item.id }));

  // One-time migration of this browser's old localStorage data into the first signed-in account.
  const migrationKey = `ituLearnMigrated_${currentUser.uid}`;
  if (!localStorage.getItem(migrationKey) && courses.length === 0 && assignments.length === 0) {
    const oldCourses = JSON.parse(localStorage.getItem("courses") || "[]");
    const oldAssignments = JSON.parse(localStorage.getItem("assignments") || "[]");
    for (const course of oldCourses) await addDoc(userCollection("courses"), course);
    for (const assignment of oldAssignments) await addDoc(userCollection("assignments"), assignment);
    localStorage.setItem(migrationKey, "true");
    if (oldCourses.length || oldAssignments.length) {
      const [newCourses, newAssignments] = await Promise.all([
        getDocs(userCollection("courses")), getDocs(userCollection("assignments"))
      ]);
      courses = newCourses.docs.map((item) => ({ ...item.data(), firestoreId: item.id }));
      assignments = newAssignments.docs.map((item) => ({ ...item.data(), firestoreId: item.id }));
    }
  } else {
    localStorage.setItem(migrationKey, "true");
  }
  renderAll();
}

function showPage(pageName) {
  document.querySelectorAll(".page-section").forEach((page) => page.classList.remove("active"));
  const page = $(`${pageName}-page`);
  if (page) page.classList.add("active");
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.page === pageName));
  const link = document.querySelector(`.nav-link[data-page="${pageName}"]`);
  $("page-title").textContent = link ? link.textContent.trim() : (pageName === "course-details" ? "Course Details" : "Dashboard");
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    if (link.dataset.page === "logout") {
      try { await signOut(auth); } catch (error) { alert(error.message); }
      return;
    }
    showPage(link.dataset.page);
  });
});

$("course-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const course = {
    name: $("course-name").value.trim(),
    code: $("course-code").value.trim().toUpperCase(),
    instructor: $("instructor-name").value.trim(),
    description: $("course-description").value.trim()
  };
  if (courses.some((item) => item.code.toLowerCase() === course.code.toLowerCase())) {
    alert("A course with this code already exists.");
    return;
  }
  try {
    const ref = await addDoc(userCollection("courses"), course);
    courses.push({ ...course, firestoreId: ref.id });
    $("course-form").reset();
    renderAll();
  } catch (error) { alert(`Could not save course: ${error.message}`); }
});

function renderCourses() {
  const list = $("course-list");
  list.replaceChildren();
  if (!courses.length) list.innerHTML = "<p>No courses added yet.</p>";
  courses.forEach((course) => {
    const card = document.createElement("div");
    card.className = "course-card";
    const title = document.createElement("h3"); title.textContent = course.name;
    const code = document.createElement("p"); code.textContent = `Course Code: ${course.code}`;
    const instructor = document.createElement("p"); instructor.textContent = `Instructor: ${course.instructor}`;
    const description = document.createElement("p"); description.textContent = `Description: ${course.description}`;
    const view = document.createElement("button"); view.type = "button"; view.textContent = "View Details";
    view.addEventListener("click", () => openCourseDetails(course.code));
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Delete Course";
    remove.addEventListener("click", () => deleteCourse(course));
    card.append(title, code, instructor, description, view, remove);
    list.appendChild(card);
  });
  const select = $("assignment-course");
  const previous = select.value;
  select.replaceChildren(new Option("Select a course", ""));
  courses.forEach((course) => select.add(new Option(`${course.name} (${course.code})`, course.code)));
  if (courses.some((course) => course.code === previous)) select.value = previous;
}

async function deleteCourse(course) {
  if (!confirm(`Delete ${course.name}? Assignments linked to it will also be deleted.`)) return;
  try {
    const linked = assignments.filter((item) => item.courseCode === course.code);
    await Promise.all([
      deleteDoc(doc(db, "users", currentUser.uid, "courses", course.firestoreId)),
      ...linked.map((item) => deleteDoc(doc(db, "users", currentUser.uid, "assignments", item.firestoreId)))
    ]);
    courses = courses.filter((item) => item.firestoreId !== course.firestoreId);
    assignments = assignments.filter((item) => item.courseCode !== course.code);
    renderAll();
  } catch (error) { alert(`Could not delete course: ${error.message}`); }
}

$("assignment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const courseCode = $("assignment-course").value;
  const selectedCourse = courses.find((course) => course.code === courseCode);
  if (!selectedCourse) { alert("Please select a valid course."); return; }
  const assignment = {
    title: $("assignment-title").value.trim(),
    courseCode,
    courseName: selectedCourse.name,
    description: $("assignment-description").value.trim(),
    deadline: $("assignment-deadline").value,
    completed: false,
    createdAt: Date.now()
  };
  try {
    const ref = await addDoc(userCollection("assignments"), assignment);
    assignments.push({ ...assignment, firestoreId: ref.id });
    $("assignment-form").reset();
    renderAll();
  } catch (error) { alert(`Could not save assignment: ${error.message}`); }
});

function renderAssignments() {
  const list = $("assignment-list");
  list.replaceChildren();
  if (!assignments.length) list.innerHTML = "<p>No assignments added yet.</p>";
  assignments.forEach((assignment) => {
    const card = document.createElement("div"); card.className = "assignment-card";
    const title = document.createElement("h3"); title.textContent = assignment.title;
    const course = document.createElement("p"); course.textContent = `Course: ${assignment.courseName} (${assignment.courseCode})`;
    const description = document.createElement("p"); description.textContent = `Description: ${assignment.description}`;
    const deadline = document.createElement("p"); deadline.textContent = `Deadline: ${assignment.deadline}`;
    const status = document.createElement("p"); status.textContent = assignment.completed ? "Completed" : "Pending";
    if (assignment.completed) status.className = "completed-label";
    const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "complete-btn";
    toggle.textContent = assignment.completed ? "Mark as Pending" : "Mark as Completed";
    toggle.addEventListener("click", () => toggleAssignment(assignment));
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "delete-btn"; remove.textContent = "Delete Assignment";
    remove.addEventListener("click", () => deleteAssignment(assignment));
    card.append(title, course, description, deadline, status, toggle, remove);
    list.appendChild(card);
  });
}

async function toggleAssignment(assignment) {
  const completed = !assignment.completed;
  try {
    await updateDoc(doc(db, "users", currentUser.uid, "assignments", assignment.firestoreId), { completed });
    assignment.completed = completed;
    renderAll();
  } catch (error) { alert(`Could not update assignment: ${error.message}`); }
}

async function deleteAssignment(assignment) {
  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "assignments", assignment.firestoreId));
    assignments = assignments.filter((item) => item.firestoreId !== assignment.firestoreId);
    renderAll();
  } catch (error) { alert(`Could not delete assignment: ${error.message}`); }
}

function openCourseDetails(courseCode) {
  const course = courses.find((item) => item.code === courseCode);
  if (!course) { alert("Course not found."); return; }
  $("detail-course-name").textContent = course.name;
  $("detail-course-code").textContent = `Course Code: ${course.code}`;
  $("detail-instructor").textContent = course.instructor;
  $("detail-description").textContent = course.description;
  const container = $("course-assignment-list"); container.replaceChildren();
  const related = assignments.filter((item) => item.courseCode === courseCode);
  if (!related.length) container.innerHTML = "<p>No assignments available for this course.</p>";
  related.forEach((item) => {
    const row = document.createElement("div"); row.className = "assignment-card";
    const title = document.createElement("h3"); title.textContent = item.title;
    const status = document.createElement("p"); status.textContent = item.completed ? "Completed" : "Pending";
    row.append(title, status); container.appendChild(row);
  });
  showPage("course-details");
}

$("back-to-courses").addEventListener("click", () => showPage("courses"));

function renderDashboard() {
  $("course-count").textContent = courses.length;
  $("assignment-count").textContent = assignments.length;
  $("completed-count").textContent = assignments.filter((item) => item.completed).length;
  const courseSummary = $("dashboard-course-summary"); courseSummary.replaceChildren();
  if (!courses.length) courseSummary.textContent = "Your enrolled courses will appear here.";
  courses.slice(0, 4).forEach((course) => {
    const p = document.createElement("p"); p.textContent = `${course.name} (${course.code})`; courseSummary.appendChild(p);
  });
  const assignmentSummary = $("dashboard-assignment-summary"); assignmentSummary.replaceChildren();
  const upcoming = assignments.filter((item) => !item.completed).sort((a, b) => (a.deadline || "").localeCompare(b.deadline || "")).slice(0, 4);
  if (!upcoming.length) assignmentSummary.textContent = "Your upcoming assignments will appear here.";
  upcoming.forEach((item) => {
    const p = document.createElement("p"); p.textContent = `${item.title} — ${item.deadline || "No deadline"}`; assignmentSummary.appendChild(p);
  });
}

function renderAll() { renderCourses(); renderAssignments(); renderDashboard(); }

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (!user) {
    appContainer.hidden = true;
    authScreen.hidden = false;
    courses = []; assignments = [];
    return;
  }
  authScreen.hidden = true;
  appContainer.hidden = false;
  const name = user.displayName || user.email.split("@")[0] || "Student";
  $("header-user-name").textContent = name;
  $("header-avatar").textContent = name.charAt(0).toUpperCase();
  $("profile-name").textContent = name;
  $("profile-email").textContent = user.email;
  try {
    await loadUserData();
    showPage("dashboard");
  } catch (error) {
    console.error("Could not load student data:", error);
    alert(`Could not load your Firestore data. Check your Firestore Rules. Details: ${error.message}`);
  }
});
