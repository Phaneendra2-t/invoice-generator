# Contributing to Invoice Automation Microservice

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for all contributors.

## Getting Started

### 1. Fork the Repository

Click the "Fork" button at the top right of the repository page.

### 2. Clone Your Fork

```bash
git clone https://github.com/your-username/invoice-automation-microservice.git
cd invoice-automation-microservice
```

### 3. Add Upstream Remote

```bash
git remote add upstream https://github.com/original-owner/invoice-automation-microservice.git
```

### 4. Create a Branch

```bash
git checkout -b feature/your-feature-name
```

## Development Workflow

### 1. Install Dependencies

```bash
npm install
cd client && npm install && cd ..
```

### 2. Set Up Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Start Development Server

```bash
# Terminal 1: Start services
docker-compose up -d

# Terminal 2: Start backend
npm run dev

# Terminal 3: Start frontend
cd client && npm run dev
```

### 4. Make Changes

- Write clean, readable code
- Follow existing code style
- Add comments for complex logic
- Update tests as needed

### 5. Run Tests

```bash
# Run all tests
npm test

# Run specific test
npm test -- invoice.test.ts

# Run with coverage
npm test -- --coverage
```

### 6. Lint Your Code

```bash
npm run lint
```

### 7. Commit Your Changes

```bash
git add .
git commit -m "feat: add new feature"
```

#### Commit Message Convention

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

Examples:
```
feat: add multi-currency support for invoices
fix: resolve OCR processing timeout issue
docs: update API documentation for payments
test: add integration tests for reconciliation
```

### 8. Push to Your Fork

```bash
git push origin feature/your-feature-name
```

### 9. Create Pull Request

1. Go to your fork on GitHub
2. Click "New Pull Request"
3. Select your branch
4. Fill in the PR template
5. Submit the PR

## Pull Request Guidelines

### PR Title

Use the same convention as commit messages:
```
feat: add invoice batch processing
fix: correct currency conversion rounding
```

### PR Description

Include:
- **What**: Brief description of changes
- **Why**: Reason for the changes
- **How**: Technical approach
- **Testing**: How you tested the changes
- **Screenshots**: If UI changes

Example:
```markdown
## What
Adds support for batch invoice processing

## Why
Users need to upload multiple invoices at once for efficiency

## How
- Implemented multipart form data handling
- Added queue-based processing for batches
- Updated UI with drag-and-drop for multiple files

## Testing
- Added unit tests for batch upload endpoint
- Tested with 100+ invoice batch
- Verified queue processing

## Screenshots
[Include screenshots if applicable]
```

### Checklist

Before submitting, ensure:

- [ ] Code follows project style guidelines
- [ ] Tests pass (`npm test`)
- [ ] Linter passes (`npm run lint`)
- [ ] Documentation updated (if needed)
- [ ] No console.log statements
- [ ] No commented-out code
- [ ] Branch is up to date with main

## Code Style Guidelines

### TypeScript

```typescript
// Use explicit types
function processInvoice(invoice: IInvoice): Promise<void> {
  // Implementation
}

// Use async/await instead of promises
async function uploadFile(file: File): Promise<string> {
  const result = await storage.upload(file);
  return result.url;
}

// Use destructuring
const { invoiceNumber, amount, currency } = invoice;

// Use template literals
const message = `Invoice ${invoiceNumber} processed successfully`;
```

### React/TSX

```tsx
// Use functional components
const InvoiceCard: React.FC<Props> = ({ invoice }) => {
  return <div>{invoice.invoiceNumber}</div>;
};

// Use hooks properly
const [loading, setLoading] = useState(false);
const { data } = useQuery('invoices', fetchInvoices);

// Extract complex logic to custom hooks
const useInvoiceUpload = () => {
  // Hook logic
};
```

### Naming Conventions

- **Files**: camelCase for utilities, PascalCase for components
  - `invoiceService.ts`
  - `InvoiceCard.tsx`

- **Variables**: camelCase
  - `const invoiceNumber = 'INV-001';`

- **Constants**: UPPER_SNAKE_CASE
  - `const MAX_FILE_SIZE = 10 * 1024 * 1024;`

- **Interfaces**: PascalCase with 'I' prefix
  - `interface IInvoice { }`

- **Types**: PascalCase
  - `type InvoiceStatus = 'pending' | 'approved';`

## Testing Guidelines

### Unit Tests

```typescript
describe('InvoiceService', () => {
  it('should create invoice successfully', async () => {
    const invoice = await invoiceService.create(mockData);
    expect(invoice).toBeDefined();
    expect(invoice.status).toBe('pending');
  });

  it('should throw error for invalid data', async () => {
    await expect(invoiceService.create(invalidData))
      .rejects.toThrow('Validation failed');
  });
});
```

### Integration Tests

```typescript
describe('Invoice API', () => {
  it('POST /api/v1/invoices/upload', async () => {
    const response = await request(app)
      .post('/api/v1/invoices/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', 'test-invoice.pdf')
      .expect(201);

    expect(response.body.success).toBe(true);
  });
});
```

## Documentation

### Code Comments

```typescript
/**
 * Processes OCR for uploaded invoice
 * @param filePath - Path to uploaded file
 * @param mimeType - File MIME type
 * @returns OCR result with extracted text and confidence
 * @throws Error if OCR processing fails
 */
async processFile(filePath: string, mimeType: string): Promise<OCRResult> {
  // Implementation
}
```

### API Documentation

Update Swagger comments for new endpoints:

```typescript
/**
 * @swagger
 * /invoices/upload:
 *   post:
 *     summary: Upload invoice file
 *     tags: [Invoices]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Invoice uploaded successfully
 */
```

## Issue Reporting

### Bug Reports

Include:
- **Description**: Clear description of the bug
- **Steps to Reproduce**: Detailed steps
- **Expected Behavior**: What should happen
- **Actual Behavior**: What actually happens
- **Environment**: OS, Node version, etc.
- **Screenshots**: If applicable
- **Logs**: Relevant error logs

### Feature Requests

Include:
- **Problem**: What problem does this solve?
- **Solution**: Proposed solution
- **Alternatives**: Other solutions considered
- **Additional Context**: Any other relevant info

## Review Process

1. **Automated Checks**: CI/CD pipeline runs tests and linting
2. **Code Review**: Maintainer reviews code quality
3. **Testing**: Reviewer tests the changes
4. **Approval**: PR is approved or changes requested
5. **Merge**: PR is merged into main branch

## Release Process

1. Version bump in package.json
2. Update CHANGELOG.md
3. Create release tag
4. Deploy to production
5. Announce release

## Questions?

- Open an issue for questions
- Join our Discord/Slack community
- Email: support@invoiceautomation.com

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

Thank you for contributing! 🎉
