let courses = JSON.parse(localStorage.getItem("courses")) || [];
let assignments = JSON.parse(localStorage.getItem("assignments")) || [];


const navLinks = document.querySelectorAll(".nav-link");

// Get all page sections
const pages = document.querySelectorAll(".page-section");

// Get the heading in the top header
const pageTitle = document.getElementById("page-title");

// Listen for clicks on navigation links
navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        // Get the page name from the clicked link
        const selectedPage = link.dataset.page;

        // Remove active class from all links
        navLinks.forEach(function(navLink) {
            navLink.classList.remove("active");
        });

        // Highlight the clicked link
        link.classList.add("active");

        // Hide all page sections
        pages.forEach(function(page) {
            page.classList.remove("active");
        });

        // Show the selected page
        const selectedSection = document.getElementById(
            selectedPage + "-page"
        );

        if (selectedSection) {
            selectedSection.classList.add("active");
        }

        // Update the top heading
        pageTitle.textContent = link.textContent.trim();

    });

});


// Get the form and course list
const courseForm = document.getElementById("course-form");
const courseList = document.getElementById("course-list");

// Listen for form submission
courseForm.addEventListener("submit", function(event) {

    event.preventDefault();

    // Get information from the form
    const courseName = document.getElementById("course-name").value;
    const courseCode = document.getElementById("course-code").value;
    const instructor = document.getElementById("instructor-name").value;
    const description = document.getElementById("course-description").value;

    // Create a course object
    const newCourse = {
        name: courseName,
        code: courseCode,
        instructor: instructor,
        description: description
    };

    // Add course object to the array
    courses.push(newCourse);

    saveCourses();

    // Display updated courses
    displayCourses();

    // Clear the form
    courseForm.reset();

});


// Function to display courses
function displayCourses() {

    courseList.innerHTML = "";

    courses.forEach(function(course, index) {

        const courseCard = document.createElement("div");

        courseCard.classList.add("course-card");

        courseCard.innerHTML = `
            <h3>${course.name}</h3>
            <p><strong>Course Code:</strong> ${course.code}</p>
            <p><strong>Instructor:</strong> ${course.instructor}</p>
            <p><strong>Description:</strong> ${course.description}</p>

            <button onclick="deleteCourse(${index})">
                Delete Course
            </button>
        `;
        const detailsButton = document.createElement("button");

        detailsButton.textContent = "View Details";

        detailsButton.addEventListener("click", function() {
          openCourseDetails(course.code);
    
        });

        courseCard.appendChild(detailsButton);

        courseList.appendChild(courseCard);
        updateDashboardStats();

    });

    if (courses.length === 0) {
        courseList.innerHTML = "<p>No courses added yet.</p>";
    }
    loadCourseOptions();

}


// Function to delete a course
function deleteCourse(index) {

    courses.splice(index, 1);
    saveCourses();
    displayCourses();

}
function saveCourses() {

    localStorage.setItem("courses", JSON.stringify(courses));

}

displayCourses();


// Get HTML elements
const assignmentForm =
    document.getElementById("assignment-form");

const assignmentList =
    document.getElementById("assignment-list");

const assignmentCourse =
    document.getElementById("assignment-course");


// Populate the course dropdown
function loadCourseOptions() {

    const dropdown = document.getElementById("assignment-course");

    // Clear old options
    dropdown.innerHTML = '<option value="">Select a course</option>';

    // Get saved courses
    const savedCourses = JSON.parse(localStorage.getItem("courses")) || [];

    // Add each course to dropdown
    savedCourses.forEach(function(course) {

        const option = document.createElement("option");

        option.value = course.code;
        option.textContent = course.name + " (" + course.code + ")";

        dropdown.appendChild(option);

    });

    console.log("Courses loaded:", savedCourses.length);

}




// Save assignments in localStorage
function saveAssignments() {

    localStorage.setItem(
        "assignments",
        JSON.stringify(assignments)
    );

}


// Create a new assignment
assignmentForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title =
        document.getElementById("assignment-title").value;

    const courseCode = assignmentCourse.value;

    const description =
        document.getElementById("assignment-description").value;

    const deadline =
        document.getElementById("assignment-deadline").value;

    // Find the selected course
    const selectedCourse = courses.find(function(course) {
        return course.code === courseCode;
    });

    if (!selectedCourse) {
        alert("Please select a valid course.");
        return;
    }

    // Create assignment object
    const newAssignment = {
        id: Date.now(),
        title: title,
        courseCode: courseCode,
        courseName: selectedCourse.name,
        description: description,
        deadline: deadline,
        completed: false
    };

    // Add assignment to array
    assignments.push(newAssignment);

    // Save and display
    saveAssignments();
    displayAssignments();

    // Clear form
    assignmentForm.reset();

});


// Display all assignments
function displayAssignments() {

    assignmentList.innerHTML = "";

    assignments.forEach(function(assignment) {

        const card = document.createElement("div");

        card.classList.add("assignment-card");

        const title = document.createElement("h3");
        title.textContent = assignment.title;

        const course = document.createElement("p");
        course.textContent =
            "Course: " + assignment.courseName +
            " (" + assignment.courseCode + ")";

        const description = document.createElement("p");
        description.textContent =
            "Description: " + assignment.description;

        const deadline = document.createElement("p");
        deadline.textContent =
            "Deadline: " + assignment.deadline;

        const status = document.createElement("p");

        if (assignment.completed) {
            status.textContent = "Completed";
            status.classList.add("completed-label");
        } else {
            status.textContent = "Pending";
        }

        card.appendChild(title);
        card.appendChild(course);
        card.appendChild(description);
        card.appendChild(deadline);
        card.appendChild(status);

        // Complete button
        const completeButton = document.createElement("button");

        completeButton.textContent =
            assignment.completed ? "Mark as Pending" : "Mark as Completed";

        completeButton.classList.add("complete-btn");

        completeButton.addEventListener("click", function() {
            toggleAssignment(assignment.id);
        });

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete Assignment";
        deleteButton.classList.add("delete-btn");

        deleteButton.addEventListener("click", function() {
            deleteAssignment(assignment.id);
        });

        card.appendChild(completeButton);
        card.appendChild(deleteButton);

        assignmentList.appendChild(card);

    });

    if (assignments.length === 0) {
        assignmentList.innerHTML =
            "<p>No assignments added yet.</p>";
    }
    updateDashboardStats();

}


// Mark assignment completed or pending
function toggleAssignment(id) {

    const assignment = assignments.find(function(item) {
        return item.id === id;
    });

    if (assignment) {
        assignment.completed = !assignment.completed;
    }

    saveAssignments();
    displayAssignments();

}


// Delete an assignment
function deleteAssignment(id) {

    assignments = assignments.filter(function(item) {
        return item.id !== id;
    });

    saveAssignments();
    displayAssignments();

}


// Load saved data when the website starts
loadCourseOptions();
displayAssignments();
function updateDashboardStats() {

    // Count total courses
    document.getElementById("course-count").textContent =
        courses.length;

    // Count total assignments
    document.getElementById("assignment-count").textContent =
        assignments.length;

    // Count completed assignments
    const completedCount = assignments.filter(function(assignment) {
        return assignment.completed === true;
    }).length;

    document.getElementById("completed-count").textContent =
        completedCount;

}
function openCourseDetails(courseCode) {

    // Find the selected course
    const selectedCourse = courses.find(function(course) {
        return course.code === courseCode;
    });

    if (!selectedCourse) {
        alert("Course not found!");
        return;
    }

    // Display course information
    document.getElementById("detail-course-name").textContent =
        selectedCourse.name;

    document.getElementById("detail-course-code").textContent =
        "Course Code: " + selectedCourse.code;

    document.getElementById("detail-instructor").textContent =
        selectedCourse.instructor;

    document.getElementById("detail-description").textContent =
        selectedCourse.description;

    // Find assignments belonging to this course
    const courseAssignments = assignments.filter(function(assignment) {
        return assignment.courseCode === courseCode;
    });

    const assignmentContainer =
        document.getElementById("course-assignment-list");

    assignmentContainer.innerHTML = "";

    if (courseAssignments.length === 0) {
        assignmentContainer.textContent =
            "No assignments available for this course.";
    }

    courseAssignments.forEach(function(assignment) {

        const item = document.createElement("div");

        item.classList.add("assignment-card");

        const title = document.createElement("h3");
        title.textContent = assignment.title;

        const status = document.createElement("p");
        status.textContent = assignment.completed
            ? "Completed"
            : "Pending";

        item.appendChild(title);
        item.appendChild(status);

        assignmentContainer.appendChild(item);

    });

    // Show Course Details page
    document.querySelectorAll(".page-section").forEach(function(page) {
        page.classList.remove("active");
    });

    document.getElementById("course-details-page")
        .classList.add("active");

    // Update page heading
    document.getElementById("page-title").textContent =
        "Course Details";

}


// Back to Courses button
document.getElementById("back-to-courses")
    .addEventListener("click", function() {

        document.querySelectorAll(".page-section").forEach(function(page) {
            page.classList.remove("active");
        });

        document.getElementById("courses-page")
            .classList.add("active");

        document.getElementById("page-title").textContent =
            "My Courses";

});



displayAssignments();
updateDashboardStats();
displayCourses();