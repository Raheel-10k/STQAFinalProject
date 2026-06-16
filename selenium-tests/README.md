# Selenium Tests — ChatApp

## Prerequisites
- **JDK 17** or later
- **Google Chrome** installed
- **Maven** (or run directly from IntelliJ IDEA)

## Setup
1. Start the backend: `cd ../app/backend && npm start`
2. Start the frontend: `cd ../app/frontend && npm run dev`

## Running from Terminal
```bash
mvn clean test
```

## Running from IntelliJ IDEA
1. Open this `selenium-tests` folder as a project in IntelliJ.
2. IntelliJ will auto-detect the `pom.xml` and import Maven dependencies.
3. Navigate to `src/test/java/com/chatapp/tests/ChatAppTest.java`.
4. Right-click the class or individual test methods → **Run**.

> **Note**: By default tests run in headless Chrome. To see the browser,
> remove the `--headless=new` argument in the `setUp()` method.
