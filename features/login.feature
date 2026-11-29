@login @REQ-101
Feature: Sign in
  As a registered shopper
  I want to sign in with my credentials
  So that I can browse the product catalogue

  @smoke
  Scenario: Standard user signs in with valid credentials
    Given the user is on the sign-in page
    When the user signs in as the standard user
    Then the product catalogue is shown
