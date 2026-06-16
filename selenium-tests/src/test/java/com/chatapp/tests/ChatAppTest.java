package com.chatapp.tests;

import org.testng.annotations.*;
import org.testng.Assert;
import org.openqa.selenium.*;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.UUID;

/**
 * Selenium E2E tests for ChatApp — covering 6 distinct flows.
 * Uses TestNG instead of JUnit.
 *
 * Prerequisites:
 *   1. Backend running on  http://localhost:3000
 *   2. Frontend running on http://localhost:5173
 *   3. Google Chrome installed
 *
 * Run:  mvn clean test
 */
public class ChatAppTest {

    private WebDriver driver;
    private WebDriverWait wait;
    private final String BASE_URL = "http://localhost:5173";
    private JavascriptExecutor js() {
        return (JavascriptExecutor) driver;
    }

    // ── Click helpers ────────────────────────────────────────────────

    private void jsClick(String id) {
        WebElement el = wait.until(ExpectedConditions.presenceOfElementLocated(By.id(id)));
        js().executeScript("arguments[0].dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, view:window}));", el);
    }

    private void jsClickSelector(String selector) {
        WebElement el = wait.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector(selector)));
        js().executeScript("arguments[0].dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, view:window}));", el);
    }

    private void jsClick(WebElement el) {
        wait.until(ExpectedConditions.presenceOfElementLocated(By.tagName("body")));
        js().executeScript("arguments[0].dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, view:window}));", el);
    }

    private void jsSubmitForm(String inputId) {
        WebElement input = wait.until(ExpectedConditions.presenceOfElementLocated(By.id(inputId)));
        js().executeScript("arguments[0].closest('form').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true}));", input);
    }

    private void type(String id, String text) {
        WebElement el = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id(id)));
        js().executeScript(
            "var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;" +
            "setter.call(arguments[0], arguments[1]);" +
            "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));" +
            "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
            el, text);
    }

    private void disableAnimations() {
        js().executeScript(
            "if (!document.getElementById('qa-no-anim')) {" +
            "  var s = document.createElement('style');" +
            "  s.id = 'qa-no-anim';" +
            "  s.textContent = '*,*::before,*::after{" +
            "    animation-duration:0s!important;" +
            "    animation-delay:0s!important;" +
            "    transition-duration:0s!important;}';" +
            "  document.head.appendChild(s);" +
            "}");
    }

    // ── Auth helpers ─────────────────────────────────────────────────

    private void goToSignup() {
        wait.until(d -> !driver.findElement(By.id("auth-title")).getText().isEmpty());
        if (!driver.findElement(By.id("auth-title")).getText().contains("Create Account")) {
            jsClick("auth-toggle");
            wait.until(ExpectedConditions.textToBePresentInElementLocated(By.id("auth-title"), "Create Account"));
        }
    }

    private void goToLogin() {
        wait.until(d -> !driver.findElement(By.id("auth-title")).getText().isEmpty());
        if (!driver.findElement(By.id("auth-title")).getText().contains("Welcome Back")) {
            jsClick("auth-toggle");
            wait.until(ExpectedConditions.textToBePresentInElementLocated(By.id("auth-title"), "Welcome Back"));
        }
    }

    private void uiLogin(String email, String password) {
        goToLogin();
        type("auth-email", email);
        type("auth-password", password);
        jsSubmitForm("auth-password");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("sidebar")));
    }

    private void ensureUserExists(String name, String email, String password) {
        goToSignup();
        type("signup-name", name);
        type("auth-email", email);
        type("auth-password", password);
        jsSubmitForm("auth-password");

        wait.until(ExpectedConditions.or(
                ExpectedConditions.visibilityOfElementLocated(By.id("sidebar")),
                ExpectedConditions.visibilityOfElementLocated(By.id("auth-error"))
        ));

        try {
            WebElement err = driver.findElement(By.id("auth-error"));
            if (err.isDisplayed() && err.getText().contains("Email already registered")) {
                uiLogin(email, password);
            }
        } catch (NoSuchElementException ignored) {
        }
    }

    private void resetSession() {
        js().executeScript("localStorage.clear();");
        driver.navigate().refresh();
        try { Thread.sleep(1000); } catch (InterruptedException ignored) {}
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.id("auth-title"), "Welcome Back"));
        disableAnimations();
    }

    // ── Setup / Teardown ─────────────────────────────────────────────

    @BeforeClass
    public void setUp() {
        ChromeOptions opts = new ChromeOptions();
        // opts.addArguments("--headless=new"); // Uncomment this line before running in Jenkins CI/CD
        opts.addArguments("--no-sandbox");
        opts.addArguments("--disable-dev-shm-usage");
        opts.addArguments("--window-size=1280,800");
        driver = new ChromeDriver(opts);
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
    }

    @AfterClass
    public void tearDown() {
        if (driver != null) driver.quit();
    }

    @BeforeMethod
    public void beforeEach() {
        driver.get(BASE_URL);
        resetSession();
    }

    // ── Tests (6 Flows) ─────────────────────────────────────────────────────────

    @Test(priority = 1, description = "Flow 1: Signup with existing email fails")
    public void testSignupFailureWithExistingEmail() {
        ensureUserExists("Duplicate User", "raheel@gmail.com", "Test@123");
        resetSession(); // log out essentially

        goToSignup();
        type("signup-name", "Another User");
        type("auth-email", "raheel@gmail.com");
        type("auth-password", "Test@123");
        jsSubmitForm("auth-password");

        WebElement error = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("auth-error")));
        wait.until(d -> !error.getText().isEmpty());
        Assert.assertTrue(error.getText().contains("Email already registered"), "Expected 'Email already registered'");
    }

    @Test(priority = 2, description = "Flow 1: Signup successfully with unique email")
    public void testSignupSuccess() {
        String uniqueEmail = "testuser_" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        goToSignup();
        type("signup-name", "Unique User");
        type("auth-email", uniqueEmail);
        type("auth-password", "Test@123");
        jsSubmitForm("auth-password");

        // Should route to sidebar immediately
        WebElement sidebar = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("sidebar")));
        Assert.assertTrue(sidebar.isDisplayed(), "Sidebar should be visible after successful signup");
    }

    @Test(priority = 3, description = "Flow 2: Login successfully")
    public void testLoginSuccess() {
        ensureUserExists("Raheel User", "raheel@gmail.com", "Test@123");
        resetSession();

        uiLogin("raheel@gmail.com", "Test@123");
        WebElement sidebar = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("sidebar")));
        Assert.assertTrue(sidebar.isDisplayed(), "Sidebar should be visible after successful login");
    }

    @Test(priority = 4, description = "Flow 3: Update Profile Name")
    public void testUpdateProfile() {
        ensureUserExists("Raheel User", "raheel@gmail.com", "Test@123");

        // Click profile button using data-cy because it has no ID
        jsClickSelector("[data-cy='btn-profile']");
        
        // Wait for modal
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("profile-name")));
        
        // Update name
        String newName = "Raheel Updated";
        type("profile-name", newName);
        jsClick("profile-save");
        
        // Modal should close or show success. We just assume it persists.
        try { Thread.sleep(500); } catch (InterruptedException ignored) {}
        
        // Verify changes by reopening
        jsClickSelector("[data-cy='btn-profile']");
        WebElement nameInput = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("profile-name")));
        Assert.assertEquals(nameInput.getAttribute("value"), newName, "Profile name should be updated");
    }

    @Test(priority = 5, description = "Flow 4 & 5: Search User and Send Message")
    public void testSearchAndSendMessage() {
        ensureUserExists("Raheel Target", "raheelk@gmail.com", "Test@123");
        resetSession();

        ensureUserExists("Raheel Sender", "raheel@gmail.com", "Test@123");

        // Open search modal
        jsClick("btn-new-chat");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("search-modal")));

        // Search for user
        type("search-email", "raheelk@gmail.com");
        jsSubmitForm("search-email");

        // Click result
        WebElement result = wait.until(ExpectedConditions.presenceOfElementLocated(By.id("search-result")));
        jsClick(result);

        // Verify chat header
        WebElement header = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("chat-main-header")));
        wait.until(d -> header.getText().toLowerCase().contains("raheel"));
        Assert.assertTrue(header.getText().toLowerCase().contains("raheel"), "Header should contain target name");

        // Send message
        String testMsg = "Hello from TestNG - " + UUID.randomUUID().toString().substring(0, 5);
        type("msg-input", testMsg);
        jsClick("msg-send");

        // Verify message appears
        WebElement messagesContainer = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("messages")));
        wait.until(d -> messagesContainer.getText().contains(testMsg));
        Assert.assertTrue(messagesContainer.getText().contains(testMsg), "Sent message should be visible in chat");
    }

    @Test(priority = 6, description = "Flow 6: Logout Flow")
    public void testLogout() {
        ensureUserExists("Raheel User", "raheel@gmail.com", "Test@123");
        
        // Ensure sidebar is visible
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("sidebar")));

        // Click logout
        jsClick("btn-logout");

        // Should redirect to Auth page (Welcome Back)
        WebElement authTitle = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("auth-title")));
        Assert.assertTrue(authTitle.getText().contains("Welcome Back") || authTitle.getText().contains("Create Account"), 
            "Should be back to Auth screen");
    }
}
