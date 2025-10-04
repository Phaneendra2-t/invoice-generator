import axios from 'axios';
import { getRedisClient, cacheGet, cacheSet } from '../config/redis';
import { logger } from './logger';

interface ExchangeRates {
  [currency: string]: number;
}

const CACHE_KEY_PREFIX = 'exchange_rate:';
const CACHE_EXPIRY = 3600; // 1 hour

export class CurrencyConverter {
  private baseUrl: string;
  private apiKey?: string;

  constructor() {
    this.baseUrl = process.env.EXCHANGE_RATE_API_URL || 'https://api.exchangerate-api.com/v4/latest';
    this.apiKey = process.env.EXCHANGE_RATE_API_KEY;
  }

  async getExchangeRates(baseCurrency: string = 'USD'): Promise<ExchangeRates> {
    const cacheKey = `${CACHE_KEY_PREFIX}${baseCurrency}`;

    try {
      // Check cache first
      const cached = await cacheGet(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Fetch from API
      const url = `${this.baseUrl}/${baseCurrency}`;
      const response = await axios.get(url, {
        timeout: 5000,
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
      });

      const rates: ExchangeRates = response.data.rates;

      // Cache the result
      await cacheSet(cacheKey, JSON.stringify(rates), CACHE_EXPIRY);

      return rates;
    } catch (error) {
      logger.error('Failed to fetch exchange rates:', error);
      
      // Return fallback rates
      return this.getFallbackRates(baseCurrency);
    }
  }

  async convert(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    try {
      const rates = await this.getExchangeRates(fromCurrency);
      const rate = rates[toCurrency];

      if (!rate) {
        throw new Error(`Exchange rate not found for ${toCurrency}`);
      }

      return this.roundByCurrency(amount * rate, toCurrency);
    } catch (error) {
      logger.error('Currency conversion failed:', error);
      throw error;
    }
  }

  roundByCurrency(amount: number, currency: string): number {
    // ISO 4217 compliant rounding
    const decimalPlaces: { [key: string]: number } = {
      'JPY': 0, // Japanese Yen has no decimal places
      'KRW': 0, // Korean Won
      'BHD': 3, // Bahraini Dinar has 3 decimal places
      'JOD': 3, // Jordanian Dinar
      'KWD': 3, // Kuwaiti Dinar
      'OMR': 3, // Omani Rial
      'TND': 3, // Tunisian Dinar
    };

    const decimals = decimalPlaces[currency] ?? 2; // Default to 2 decimal places
    return Number(amount.toFixed(decimals));
  }

  private getFallbackRates(baseCurrency: string): ExchangeRates {
    // Fallback rates (approximate, for emergency use only)
    const fallbackRates: { [key: string]: ExchangeRates } = {
      'USD': {
        'EUR': 0.92,
        'GBP': 0.79,
        'JPY': 149.50,
        'AUD': 1.53,
        'CAD': 1.36,
        'CHF': 0.88,
        'CNY': 7.24,
        'INR': 83.12,
        'USD': 1.00,
      },
    };

    return fallbackRates[baseCurrency] || fallbackRates['USD'];
  }

  getSupportedCurrencies(): string[] {
    return ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR'];
  }

  validateCurrency(currency: string): boolean {
    return this.getSupportedCurrencies().includes(currency.toUpperCase());
  }
}

export default new CurrencyConverter();
