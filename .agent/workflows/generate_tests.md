---
description: Generate automated tests from doc/test_cases.md
---

# Test Generation Workflow

This workflow allows the user to define test cases in documentation, and the agent to implement them in code.

## 1. User Action: Define Test Cases

The user should add new test cases to `doc/test_cases.md` under the **"待实现 (Pending)"** section using a simple list format:

```markdown
## 待实现 (Pending)

- `[Unit]` **Test Name**: Expected behavior.
- `[E2E]` **Test Name**: Expected behavior.
```

## 2. Agent Action: Implement Tests

When asked to "generate tests" or "implement test cases", the agent will:

1.  **Read** `doc/test_cases.md`.
2.  **Parse** the "Pending" section (look for lines starting with `- `).
3.  **For each Test Case**:
    - Determine type (`[Unit]` or `[E2E]`).
    - Understand the description and expected result.
    - **Unit**: Update/Create `.test.js` files.
    - **E2E**: Update/Create `.spec.js` files.
4.  **Verify**: Run `pnpm test` or `pnpm test:e2e` to ensure the new tests pass.
5.  **Update Doc**: Move the implemented cases from "Pending Implementation" to the appropriate section (e.g., "1. Unit Tests" or "2. E2E Tests") in `doc/test_cases.md`.
