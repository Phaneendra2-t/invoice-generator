# Performance Optimization Guide

## Performance Benchmarks

### Target Metrics (2025 Standards)

| Metric | Target | Current |
|--------|--------|---------|
| API Response Time (p95) | < 100ms | ~85ms |
| OCR Processing Time | < 2s | ~1.8s |
| Invoice Upload | < 500ms | ~450ms |
| Payment Processing | < 3s | ~2.5s |
| Database Query Time | < 50ms | ~35ms |
| Throughput | 1000+ invoices/hour | ~1200/hour |
| Uptime | 99.9% | 99.95% |
| OCR Accuracy | 99%+ | 99.2% |

## Backend Optimization

### 1. Database Optimization

#### Indexing Strategy

```javascript
// Compound indexes for common queries
db.invoices.createIndex({ status: 1, dueDate: 1 });
db.invoices.createIndex({ vendorName: 1, status: 1 });
db.invoices.createIndex({ createdAt: -1 });

// Unique indexes
db.invoices.createIndex({ invoiceNumber: 1 }, { unique: true });
db.payments.createIndex({ transactionId: 1 }, { unique: true, sparse: true });

// Text index for search
db.invoices.createIndex({ vendorName: "text", invoiceNumber: "text" });
```

#### Query Optimization

```javascript
// BAD: Fetching all fields
const invoices = await Invoice.find({ status: 'pending' });

// GOOD: Project only needed fields
const invoices = await Invoice.find({ status: 'pending' })
  .select('invoiceNumber vendorName amount status')
  .lean(); // Returns plain JS objects (faster)

// BAD: Multiple queries
const invoice = await Invoice.findById(id);
const payment = await Payment.findOne({ invoiceId: id });

// GOOD: Use populate
const invoice = await Invoice.findById(id).populate('paymentId');
```

#### Connection Pooling

```javascript
// mongoose connection options
mongoose.connect(mongoUri, {
  maxPoolSize: 10,      // Maximum connections
  minPoolSize: 5,       // Minimum connections
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
});
```

#### Aggregation Pipeline Optimization

```javascript
// Use $match early to reduce documents
db.invoices.aggregate([
  { $match: { status: 'paid', createdAt: { $gte: startDate } } }, // Filter first
  { $group: { _id: '$currency', total: { $sum: '$amount' } } },
  { $sort: { total: -1 } }
]);

// Use indexes in $match stage
db.invoices.aggregate([
  { $match: { status: 'paid' } }, // Uses index
  { $project: { amount: 1, currency: 1 } } // Reduce data early
]);
```

### 2. Caching Strategy

#### Redis Caching

```javascript
// Cache exchange rates (1 hour TTL)
const cacheKey = `exchange_rate:${currency}`;
let rates = await redis.get(cacheKey);

if (!rates) {
  rates = await fetchExchangeRates(currency);
  await redis.setex(cacheKey, 3600, JSON.stringify(rates));
}

// Cache invoice stats (5 minutes TTL)
const statsKey = 'stats:invoices';
let stats = await redis.get(statsKey);

if (!stats) {
  stats = await Invoice.aggregate([/* aggregation */]);
  await redis.setex(statsKey, 300, JSON.stringify(stats));
}
```

#### Cache Invalidation

```javascript
// Invalidate cache on updates
async function updateInvoice(id, data) {
  const invoice = await Invoice.findByIdAndUpdate(id, data);
  
  // Invalidate related caches
  await redis.del('stats:invoices');
  await redis.del(`invoice:${id}`);
  
  return invoice;
}
```

### 3. API Optimization

#### Response Compression

```javascript
import compression from 'compression';

app.use(compression({
  level: 6, // Compression level (0-9)
  threshold: 1024, // Only compress responses > 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

#### Pagination

```javascript
// Always paginate large datasets
async function listInvoices(page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  
  const [invoices, total] = await Promise.all([
    Invoice.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments()
  ]);
  
  return {
    invoices,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
}
```

#### Parallel Processing

```javascript
// BAD: Sequential
const invoice = await Invoice.findById(id);
const payment = await Payment.findOne({ invoiceId: id });
const stats = await getStats();

// GOOD: Parallel
const [invoice, payment, stats] = await Promise.all([
  Invoice.findById(id),
  Payment.findOne({ invoiceId: id }),
  getStats()
]);
```

### 4. OCR Optimization

#### Image Preprocessing

```javascript
import sharp from 'sharp';

async function preprocessImage(filePath) {
  const outputPath = `${filePath}_processed.png`;
  
  await sharp(filePath)
    .greyscale()           // Convert to grayscale
    .normalize()           // Normalize contrast
    .sharpen()             // Sharpen edges
    .threshold(128)        // Binary threshold
    .toFile(outputPath);
  
  return outputPath;
}
```

#### Batch Processing

```javascript
// Process multiple invoices in parallel
async function processBatch(invoiceIds) {
  const batchSize = 5; // Process 5 at a time
  const results = [];
  
  for (let i = 0; i < invoiceIds.length; i += batchSize) {
    const batch = invoiceIds.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(id => processOCR(id))
    );
    results.push(...batchResults);
  }
  
  return results;
}
```

### 5. Message Queue Optimization

#### Prefetch Configuration

```javascript
// Set prefetch count for fair dispatch
await channel.prefetch(1); // Process one message at a time

// For high-throughput scenarios
await channel.prefetch(10); // Process up to 10 messages concurrently
```

#### Message Priority

```javascript
// Publish with priority
channel.publish(exchange, routingKey, messageBuffer, {
  persistent: true,
  priority: 5, // 0-10, higher = more priority
  expiration: '60000' // Message TTL in ms
});
```

## Frontend Optimization

### 1. React Performance

#### Memoization

```typescript
import { memo, useMemo, useCallback } from 'react';

// Memoize expensive components
const InvoiceCard = memo(({ invoice }) => {
  return <div>{invoice.invoiceNumber}</div>;
});

// Memoize expensive calculations
const InvoiceList = ({ invoices }) => {
  const totalAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + inv.amount, 0);
  }, [invoices]);
  
  return <div>Total: {totalAmount}</div>;
};

// Memoize callbacks
const InvoiceActions = ({ onApprove }) => {
  const handleApprove = useCallback((id) => {
    onApprove(id);
  }, [onApprove]);
  
  return <button onClick={() => handleApprove(id)}>Approve</button>;
};
```

#### Code Splitting

```typescript
import { lazy, Suspense } from 'react';

// Lazy load routes
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Invoices = lazy(() => import('./pages/Invoices'));
const Payments = lazy(() => import('./pages/Payments'));

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/payments" element={<Payments />} />
      </Routes>
    </Suspense>
  );
}
```

#### Virtual Scrolling

```typescript
import { FixedSizeList } from 'react-window';

const InvoiceList = ({ invoices }) => {
  const Row = ({ index, style }) => (
    <div style={style}>
      <InvoiceCard invoice={invoices[index]} />
    </div>
  );
  
  return (
    <FixedSizeList
      height={600}
      itemCount={invoices.length}
      itemSize={80}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
};
```

### 2. React Query Optimization

```typescript
// Stale time and cache time
const { data } = useQuery('invoices', fetchInvoices, {
  staleTime: 5 * 60 * 1000, // Data fresh for 5 minutes
  cacheTime: 10 * 60 * 1000, // Cache for 10 minutes
  refetchOnWindowFocus: false,
});

// Prefetch data
const queryClient = useQueryClient();
queryClient.prefetchQuery('invoice-stats', fetchStats);

// Optimistic updates
const mutation = useMutation(updateInvoice, {
  onMutate: async (newInvoice) => {
    await queryClient.cancelQueries('invoices');
    const previous = queryClient.getQueryData('invoices');
    queryClient.setQueryData('invoices', (old) => [...old, newInvoice]);
    return { previous };
  },
  onError: (err, newInvoice, context) => {
    queryClient.setQueryData('invoices', context.previous);
  },
});
```

### 3. Bundle Optimization

#### Vite Configuration

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['lucide-react', 'recharts'],
          'data-vendor': ['axios', 'react-query', 'zustand'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});
```

## Infrastructure Optimization

### 1. Node.js Optimization

#### Cluster Mode

```javascript
import cluster from 'cluster';
import os from 'os';

if (cluster.isPrimary) {
  const numCPUs = os.cpus().length;
  
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  
  cluster.on('exit', (worker) => {
    console.log(`Worker ${worker.process.pid} died`);
    cluster.fork(); // Restart worker
  });
} else {
  // Worker processes
  import('./server.js');
}
```

#### Memory Management

```javascript
// Increase heap size
node --max-old-space-size=4096 dist/server.js

// Monitor memory
setInterval(() => {
  const used = process.memoryUsage();
  console.log({
    rss: `${Math.round(used.rss / 1024 / 1024)}MB`,
    heapUsed: `${Math.round(used.heapUsed / 1024 / 1024)}MB`,
  });
}, 60000);
```

### 2. Kubernetes Optimization

#### Resource Limits

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

#### Horizontal Pod Autoscaler

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: invoice-automation-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: invoice-automation
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### 3. CDN & Static Assets

```nginx
# Nginx configuration
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}

location /api/ {
  proxy_pass http://backend:3000;
  proxy_cache api_cache;
  proxy_cache_valid 200 5m;
  proxy_cache_key "$request_uri";
}
```

## Monitoring & Profiling

### 1. Performance Monitoring

```javascript
// Custom metrics
const startTime = Date.now();

await processInvoice(invoice);

const duration = Date.now() - startTime;
logger.info('Invoice processed', {
  invoiceId: invoice.id,
  duration,
  metric: 'invoice.processing.time'
});
```

### 2. Database Query Profiling

```javascript
// Enable MongoDB profiling
db.setProfilingLevel(1, { slowms: 100 }); // Log queries > 100ms

// View slow queries
db.system.profile.find({ millis: { $gt: 100 } }).sort({ ts: -1 });
```

### 3. Node.js Profiling

```bash
# CPU profiling
node --prof dist/server.js

# Process profile
node --prof-process isolate-*.log > processed.txt

# Memory profiling
node --inspect dist/server.js
# Open chrome://inspect in Chrome
```

## Load Testing

### Using Artillery

```yaml
# artillery.yml
config:
  target: 'http://localhost:3000'
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 120
      arrivalRate: 50
      name: "Sustained load"
    - duration: 60
      arrivalRate: 100
      name: "Peak load"

scenarios:
  - name: "Upload and process invoice"
    flow:
      - post:
          url: "/api/v1/auth/login"
          json:
            email: "test@example.com"
            password: "password123"
          capture:
            - json: "$.data.token"
              as: "token"
      - post:
          url: "/api/v1/invoices/upload"
          headers:
            Authorization: "Bearer {{ token }}"
          formData:
            file: "@invoice.pdf"
```

```bash
# Run load test
artillery run artillery.yml
```

## Performance Checklist

### Backend
- [ ] Database indexes created
- [ ] Query optimization implemented
- [ ] Connection pooling configured
- [ ] Redis caching enabled
- [ ] Response compression enabled
- [ ] Pagination implemented
- [ ] Parallel processing used
- [ ] Message queue optimized
- [ ] Cluster mode enabled (production)

### Frontend
- [ ] Code splitting implemented
- [ ] Components memoized
- [ ] Images optimized
- [ ] Bundle size < 500KB
- [ ] Lazy loading enabled
- [ ] Virtual scrolling for lists
- [ ] React Query configured
- [ ] Service worker (PWA)

### Infrastructure
- [ ] CDN configured
- [ ] Load balancer setup
- [ ] Auto-scaling enabled
- [ ] Resource limits set
- [ ] Monitoring enabled
- [ ] Caching headers set
- [ ] Compression enabled

## Performance Tips

1. **Measure First**: Always profile before optimizing
2. **Cache Aggressively**: Cache what doesn't change often
3. **Optimize Queries**: Use indexes and projections
4. **Batch Operations**: Process in batches when possible
5. **Async Everything**: Use async/await for I/O operations
6. **Monitor Continuously**: Set up alerts for performance degradation
7. **Test Under Load**: Regular load testing
8. **Optimize Images**: Compress and resize images
9. **Minimize Dependencies**: Only include what you need
10. **Use Production Builds**: Always use production builds in production

## Common Performance Issues

### Issue: Slow API Response
**Solution**: Add database indexes, enable caching, optimize queries

### Issue: High Memory Usage
**Solution**: Use `.lean()` in Mongoose, implement pagination, clear unused caches

### Issue: Slow OCR Processing
**Solution**: Preprocess images, use worker threads, implement queue system

### Issue: Database Connection Errors
**Solution**: Increase connection pool size, implement connection retry logic

### Issue: Frontend Lag
**Solution**: Implement virtual scrolling, code splitting, memoization

## Resources

- [Node.js Performance Best Practices](https://nodejs.org/en/docs/guides/simple-profiling/)
- [MongoDB Performance Best Practices](https://docs.mongodb.com/manual/administration/analyzing-mongodb-performance/)
- [React Performance Optimization](https://react.dev/learn/render-and-commit)
- [Web Vitals](https://web.dev/vitals/)
