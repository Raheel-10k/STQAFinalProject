/// <reference types="cypress" />

function ensureUserExists(name, email, password) {
  // If we are on the login screen (input-name is missing), toggle to signup
  cy.get('body').then(($body) => {
    if ($body.find('[data-cy="input-name"]').length === 0) {
      cy.get('[data-cy="auth-toggle"]').click();
    }
  });

  cy.get('[data-cy="input-name"]', { timeout: 10000 }).should('be.visible').clear().type(name);
  cy.get('[data-cy="input-email"]').clear().type(email);
  cy.get('[data-cy="input-password"]').clear().type(password);
  cy.get('[data-cy="btn-submit"]').click();

  cy.get('[data-cy="sidebar"], [data-cy="auth-error"]', { timeout: 10000 }).should('exist');

  cy.get('body').then(($body) => {
    const errorEl = $body.find('[data-cy="auth-error"]');
    if (errorEl.length > 0 && errorEl.text().includes('Email already registered')) {
      cy.get('[data-cy="auth-toggle"]').click();
      cy.get('[data-cy="input-email"]').clear().type(email);
      cy.get('[data-cy="input-password"]').clear().type(password);
      cy.get('[data-cy="btn-submit"]').click();
    }
  });
  cy.get('[data-cy="sidebar"]', { timeout: 10000 }).should('be.visible');
}

describe('ChatApp — Cypress E2E (6 Flows)', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.clearLocalStorage();
  });

  it('Flow 1: Signup with existing email fails', () => {
    ensureUserExists('Duplicate User', 'raheel@gmail.com', 'Test@123');
    cy.clearLocalStorage();
    cy.reload();

    cy.get('body').then(($body) => {
      if ($body.find('[data-cy="input-name"]').length === 0) {
        cy.get('[data-cy="auth-toggle"]').click();
      }
    });

    cy.get('[data-cy="input-name"]', { timeout: 10000 }).should('be.visible').clear().type('Raheel Duplicate');
    cy.get('[data-cy="input-email"]').clear().type('raheel@gmail.com');
    cy.get('[data-cy="input-password"]').clear().type('Test@123');
    cy.get('[data-cy="btn-submit"]').click();

    cy.get('[data-cy="auth-error"]', { timeout: 5000 })
      .should('be.visible')
      .and('contain.text', 'Email already registered');
  });

  it('Flow 1: Signup successfully with unique email', () => {
    const uniqueEmail = `testuser_${Date.now()}@example.com`;
    
    cy.get('body').then(($body) => {
      if ($body.find('[data-cy="input-name"]').length === 0) {
        cy.get('[data-cy="auth-toggle"]').click();
      }
    });

    cy.get('[data-cy="input-name"]', { timeout: 10000 }).should('be.visible').clear().type('Unique User');
    cy.get('[data-cy="input-email"]').clear().type(uniqueEmail);
    cy.get('[data-cy="input-password"]').clear().type('Test@123');
    cy.get('[data-cy="btn-submit"]').click();

    cy.get('[data-cy="sidebar"]', { timeout: 10000 }).should('be.visible');
  });

  it('Flow 2: Login successfully', () => {
    ensureUserExists('Raheel User', 'raheel@gmail.com', 'Test@123');
    cy.clearLocalStorage();
    cy.reload();

    cy.get('body').then(($body) => {
      // If we are on signup screen (input-name is present), toggle to login
      if ($body.find('[data-cy="input-name"]').length > 0) {
        cy.get('[data-cy="auth-toggle"]').click();
      }
    });

    cy.get('[data-cy="input-email"]', { timeout: 10000 }).should('be.visible').clear().type('raheel@gmail.com');
    cy.get('[data-cy="input-password"]').clear().type('Test@123');
    cy.get('[data-cy="btn-submit"]').click();

    cy.get('[data-cy="sidebar"]', { timeout: 10000 }).should('be.visible');
  });

  it('Flow 3: Update Profile Name', () => {
    ensureUserExists('Raheel User', 'raheel@gmail.com', 'Test@123');

    cy.get('[data-cy="btn-profile"]', { timeout: 10000 }).should('be.visible').click();
    cy.get('[data-cy="profile-name"]', { timeout: 5000 }).should('be.visible');
    
    const newName = 'Raheel Updated ' + Math.floor(Math.random() * 100);
    cy.get('[data-cy="profile-name"]').clear().type(newName);
    cy.get('[data-cy="profile-save"]').click();

    cy.get('[data-cy="btn-profile"]').click();
    cy.get('[data-cy="profile-name"]', { timeout: 5000 }).should('have.value', newName);
  });

  it('Flow 4 & 5: Search User and Send Message', () => {
    ensureUserExists('Raheel Target', 'raheelk@gmail.com', 'Test@123');
    cy.get('[data-cy="btn-logout"]', { timeout: 10000 }).should('be.visible').click();
    
    ensureUserExists('Raheel Sender', 'raheel@gmail.com', 'Test@123');

    cy.get('[data-cy="btn-new-chat"]', { timeout: 10000 }).should('be.visible').click();
    cy.get('[data-cy="search-modal"]', { timeout: 5000 }).should('be.visible');

    cy.get('[data-cy="search-email"]').should('be.visible').clear().type('raheelk@gmail.com{enter}');
    
    cy.get('[data-cy="search-result"]', { timeout: 5000 }).should('be.visible').first().click();

    cy.get('.chat-main-header').should(($el) => {
      expect($el.text().toLowerCase()).to.include('raheel');
    });

    const testMsg = `Hello Cypress ${Date.now()}`;
    cy.get('[data-cy="msg-input"]').should('be.visible').clear().type(testMsg);
    cy.get('[data-cy="msg-send"]').click();

    cy.get('[data-cy="messages"]', { timeout: 5000 }).should('contain.text', testMsg);
  });

  it('Flow 6: Logout Flow', () => {
    ensureUserExists('Raheel User', 'raheel@gmail.com', 'Test@123');
    
    cy.get('[data-cy="sidebar"]', { timeout: 10000 }).should('be.visible');
    cy.get('[data-cy="btn-logout"]').click();

    cy.contains(/Welcome Back|Create Account/i, { timeout: 5000 }).should('be.visible');
  });
});
