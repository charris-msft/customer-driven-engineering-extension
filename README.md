# Customer Driven Engineering Toolkit

VS Code extension for Customer Driven Engineering.

## Features

- **Feedback Management**: Capture customer feedback directly in VS Code.
- **Spec Scaffolding**: Generate feature specifications following CDE principles.
- **AI Spec Drafting**: Draft specs from feedback using GitHub Copilot.
- **CDE Explorer**: Manage your feedback, specs, and personas.

## Usage

### Getting Started
- Open the **Welcome** page to see the "Customer Driven Engineering Flow" walkthrough.
- Run `CDE: Start Workflow` for an interactive guide through the process.

### Feedback
- Run `CDE: New Feedback` to create a new feedback item.
- Run `CDE: Paste Feedback` to create from clipboard.

### Specs
- Run `CDE: New Spec` to create a new feature spec.
- Select feedback files in Explorer, right-click and choose `CDE: Draft Spec from Feedback` to use AI.

### Explorer
- Use the "CDE" view in the Activity Bar to navigate your artifacts.

## Configuration

- `cde.feedbackDir`: Directory to store feedback files (default: `feedback`).
- `cde.specsDir`: Directory to store specifications (default: `specs`).
