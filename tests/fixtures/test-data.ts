/**
 * Shared test data and selectors for Playwright E2E tests
 */

export const TEST_USER = {
  username: 'pw_testuser',
  email: 'pw_testuser@test.com',
  password: 'TestPass123',
};

export const SIGNUP_USER = {
  username: `pw_signup_${Date.now()}`,
  email: `pw_signup_${Date.now()}@test.com`,
  password: 'TestPass123',
};

/** Common selectors used across tests */
export const selectors = {
  // Sign In page
  signIn: {
    username: '#username',
    password: '#password',
    submitBtn: 'button[type="submit"]',
    googleBtn: 'button:has-text("Continue with Google")',
    signUpLink: 'a[href="/signup"]',
    errorMessage: '.errorMessage',
  },
  // Sign Up page
  signUp: {
    username: '#username',
    email: '#email',
    password: '#password',
    confirmPassword: '#confirmPassword',
    submitBtn: 'button[type="submit"]',
    googleBtn: 'button:has-text("Continue with Google")',
    signInLink: 'a[href="/signin"]',
    errorMessage: '.error, .errorMessage',
    successMessage: '.successMessage',
  },
  // Profile page
  profile: {
    logoutBtn: 'button:has-text("Logout")',
    homeBtn: 'button:has-text("Home")',
    newUsername: '#newUsername',
    currentPassword: '#currentPassword',
    newPassword: '#newPassword',
    confirmPassword: '#confirmPassword',
  },
};

export const API_BASE = 'http://deepak-1.com:5000';
