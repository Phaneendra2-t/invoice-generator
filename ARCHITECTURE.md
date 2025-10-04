# System Architecture

## Overview

The Invoice Automation Microservice is built using an event-driven architecture with clear separation of concerns. The system processes invoices through multiple stages: upload → OCR extraction → validation → approval → payment → reconciliation.

## Architecture Patterns

### 1. Event-Driven Architecture
- **Message Broker**: RabbitMQ with topic exchanges
- **Event Publishing**: Loose coupling between services
- **Async Processing**: Non-blocking operations via queues
- **Dead Letter Queues**: Failed message handling

### 2. Microservice Principles
- **Single Responsibility**: Each service handles one domain
- **Independent Deployment**: Services can be deployed separately
- **Technology Agnostic**: Can use different tech stacks
- **Decentralized Data**: Each service owns its data

### 3. Layered Architecture

```
┌─────────────────────────────────────────────────────┐
│                 Presentation Layer                  │
│              (React Dashboard + API)                │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│                  Application Layer                  │
│         (Controllers, Routes, Middleware)           │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│                   Business Layer                    │
│        (Services, Workers, Business Logic)          │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│                    Data Layer                       │
│         (Models, Database, Cache, Queue)            │
└─────────────────────────────────────────────────────┘
```

## Component Breakdown

### API Gateway (Express.js)
- **Purpose**: Single entry point for all client requests
- **Responsibilities**:
  - Request routing
  - Authentication/Authorization
  - Rate limiting
  - Request validation
  - Error handling
  - Logging

### Controllers
- **InvoiceController**: Invoice CRUD operations
- **PaymentController**: Payment processing
- **ReconciliationController**: Report generation
- **AuthController**: User authentication

### Services
- **OCRService**: Invoice text extraction
- **PaymentService**: Payment gateway integration
- **ReconciliationService**: Payment matching
- **CurrencyConverter**: Multi-currency support

### Workers (Background Processes)
- **OCRWorker**: Processes uploaded invoices
- **PaymentWorker**: Handles payment transactions
- **ReconciliationWorker**: Matches payments to invoices
- **NotificationWorker**: Sends alerts

### Data Models
- **Invoice**: Core invoice entity
- **Payment**: Payment transaction records
- **User**: User accounts and roles

## Data Flow

### Invoice Processing Flow

```
1. User uploads invoice (PDF/JPG)
   ↓
2. API creates Invoice record (status: pending)
   ↓
3. Publish "invoice.uploaded" event
   ↓
4. OCRWorker consumes event
   ↓
5. Tesseract extracts text
   ↓
6. Parse structured data (vendor, amount, date)
   ↓
7. Update Invoice (status: extracted)
   ↓
8. Validate extracted data
   ↓
9. If valid → status: validated
   If invalid → flag discrepancies
   ↓
10. Auto-approve if amount < threshold
    ↓
11. Publish "invoice.approved" event
    ↓
12. PaymentWorker creates payment intent
    ↓
13. Process payment via Stripe
    ↓
14. Publish "payment.succeeded" event
    ↓
15. ReconciliationWorker matches payment
    ↓
16. Update Invoice (status: reconciled)
```

## Message Queue Design

### Exchanges
- **invoice_events** (topic): All invoice-related events

### Queues
- **ocr_processing**: Invoice OCR tasks
- **payment_processing**: Payment transactions
- **reconciliation**: Payment matching
- **notifications**: Alert delivery

### Routing Keys
- `invoice.uploaded`
- `invoice.extracted`
- `invoice.validated`
- `invoice.approved`
- `payment.initiated`
- `payment.succeeded`
- `payment.failed`
- `reconciliation.completed`

## Database Schema

### MongoDB Collections

#### invoices
```javascript
{
  _id: ObjectId,
  invoiceNumber: String (unique, indexed),
  vendorName: String (indexed),
  amount: Number (indexed),
  currency: String,
  issueDate: Date (indexed),
  dueDate: Date (indexed),
  status: String (indexed),
  lineItems: Array,
  ocrData: Object,
  validationFlags: Object,
  approvalData: Object,
  paymentId: ObjectId (ref: Payment),
  fileUrl: String,
  createdAt: Date,
  updatedAt: Date
}
```

#### payments
```javascript
{
  _id: ObjectId,
  invoiceId: ObjectId (ref: Invoice, indexed),
  amount: Number,
  currency: String,
  status: String (indexed),
  paymentMethod: String,
  transactionId: String (unique, indexed),
  retryCount: Number,
  reconciliationData: Object,
  createdAt: Date,
  updatedAt: Date
}
```

#### users
```javascript
{
  _id: ObjectId,
  email: String (unique, indexed),
  password: String (hashed),
  name: String,
  role: String (enum: admin, editor, viewer),
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Caching Strategy

### Redis Cache
- **Exchange Rates**: 1 hour TTL
- **User Sessions**: 7 days TTL
- **API Response Cache**: 5 minutes TTL (for stats)

### Cache Keys
- `exchange_rate:{currency}` - Exchange rate data
- `session:{userId}` - User session
- `stats:invoices` - Invoice statistics

## Security Architecture

### Authentication Flow
```
1. User submits credentials
   ↓
2. Server validates against database
   ↓
3. Generate JWT with user payload
   ↓
4. Return token to client
   ↓
5. Client stores token (localStorage)
   ↓
6. Include token in Authorization header
   ↓
7. Middleware verifies JWT signature
   ↓
8. Extract user from token
   ↓
9. Check role-based permissions
   ↓
10. Allow/Deny request
```

### Security Layers
1. **Transport**: HTTPS/TLS
2. **Authentication**: JWT tokens
3. **Authorization**: RBAC
4. **Input Validation**: Zod schemas
5. **Rate Limiting**: Express rate limiter
6. **Data Encryption**: AES-256
7. **Password Hashing**: bcrypt (12 rounds)

## Scalability Considerations

### Horizontal Scaling
- **Stateless API**: No session state in memory
- **Load Balancing**: Nginx/AWS ALB
- **Database Replication**: MongoDB replica sets
- **Cache Distribution**: Redis cluster
- **Queue Partitioning**: RabbitMQ sharding

### Vertical Scaling
- **Resource Limits**: Kubernetes resource quotas
- **Auto-scaling**: HPA based on CPU/memory
- **Connection Pooling**: Optimized pool sizes

## Monitoring & Observability

### Metrics
- Request rate (req/sec)
- Response time (p50, p95, p99)
- Error rate (%)
- OCR processing time
- Queue depth
- Database connections

### Logging
- **Levels**: error, warn, info, debug
- **Format**: JSON structured logs
- **Rotation**: Daily rotation, 30-day retention
- **Aggregation**: ELK stack compatible

### Health Checks
- `/health` - Overall system health
- Database connectivity
- Redis connectivity
- RabbitMQ connectivity

## Disaster Recovery

### Backup Strategy
- **Database**: Daily automated backups
- **Files**: S3 with versioning
- **Retention**: 30 days

### Recovery Procedures
1. Restore database from backup
2. Replay failed messages from DLQ
3. Reprocess pending invoices
4. Verify data integrity

## Performance Optimization

### Database
- Compound indexes on frequently queried fields
- Aggregation pipeline optimization
- Connection pooling

### API
- Response compression (gzip)
- Pagination for large datasets
- Field projection (select only needed fields)

### OCR
- Image preprocessing (grayscale, sharpen)
- Parallel processing for batches
- Result caching

## Technology Decisions

### Why MongoDB?
- Flexible schema for invoice variations
- Rich query capabilities
- Horizontal scaling support
- Document model fits invoice structure

### Why RabbitMQ?
- Reliable message delivery
- Topic-based routing
- Dead letter queue support
- Battle-tested in production

### Why Redis?
- Fast in-memory operations
- TTL support for cache expiry
- Pub/sub capabilities
- Atomic operations

### Why Tesseract?
- Open-source (no API costs)
- Offline processing
- Multi-language support
- Customizable preprocessing

## Future Enhancements

1. **GraphQL API**: More flexible data fetching
2. **gRPC**: Inter-service communication
3. **Kafka**: Higher throughput message streaming
4. **Elasticsearch**: Advanced search capabilities
5. **Machine Learning**: Invoice classification
6. **Blockchain**: Immutable audit trail
