# ChatApp Test Suite

This repository contains the comprehensive STQA testing suite for the Chat App, including UI tests in Selenium and Cypress, as well as API Load testing in JMeter. 

## Test Automation Coverage (6 Flows)

We have identified **6 distinct user flows** to be automated across both Selenium and Cypress. Each of these flows corresponds to an API layer that is also load-tested using JMeter.

### Flow 1: User Signup (Valid & Duplicate)
* **Description:** Verifies that a user can register for a new account. Also tests duplicate email rejection.
* **Expected Result:** Successful authentication redirects to the main chat sidebar. Duplicate signup attempts correctly show an "Email already registered" error message.

### Flow 2: User Login
* **Description:** Verifies that a registered user can log back in.
* **Expected Result:** Submitting valid credentials redirects to the main chat sidebar.

### Flow 3: Update Profile
* **Description:** Validates that a user can update their display name and profile image.
* **Expected Result:** Saving the profile updates the UI with the new display name.

### Flow 4: Search for a User
* **Description:** Validates the user search functionality via email.
* **Expected Result:** Entering a registered email returns the correct user profile in the search modal.

### Flow 5: Send and Receive Direct Message
* **Description:** Tests the core functionality of sending a one-on-one text message.
* **Expected Result:** The sender's chat UI updates with the sent message immediately. 

### Flow 6: Logout Flow
* **Description:** Ensures the user can securely terminate their session.
* **Expected Result:** Clicking the logout button clears the session/local storage and redirects the user back to the authentication screen.

---

## Directory Structure
* `selenium-tests/` - Contains the Java + TestNG Selenium test automation suite.
* `cypress-tests/` - Contains the Cypress E2E test suite.
* `jmeter-tests/` - Contains the JMeter (`.jmx`) API load testing plans.
* `app/` - The Chat App source code (if applicable).

## CI/CD integration
This repository uses a **Monorepo** strategy and features a Jenkins CI/CD pipeline tailored specifically for `selenium-tests` and `cypress-tests`. It utilizes the **TestNG Reports Analyzer** plugin for dashboard generation.
