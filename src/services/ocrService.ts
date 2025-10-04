import Tesseract from 'tesseract.js';
import sharp from 'sharp';
import pdfParse from 'pdf-parse';
import { logger } from '../utils/logger';
import fs from 'fs/promises';

export interface OCRResult {
  rawText: string;
  confidence: number;
  processingTime: number;
  language: string;
}

export interface ExtractedInvoiceData {
  invoiceNumber?: string;
  vendorName?: string;
  vendorEmail?: string;
  vendorAddress?: string;
  amount?: number;
  currency?: string;
  issueDate?: Date;
  dueDate?: Date;
  lineItems?: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  taxAmount?: number;
  subtotal?: number;
}

export class OCRService {
  private confidenceThreshold: number;
  private language: string;

  constructor() {
    this.confidenceThreshold = parseFloat(process.env.OCR_CONFIDENCE_THRESHOLD || '0.85');
    this.language = process.env.OCR_LANGUAGE || 'eng';
  }

  async processFile(filePath: string, mimeType: string): Promise<OCRResult> {
    const startTime = Date.now();

    try {
      let text: string;

      if (mimeType === 'application/pdf') {
        text = await this.extractTextFromPDF(filePath);
      } else if (mimeType.startsWith('image/')) {
        text = await this.extractTextFromImage(filePath);
      } else {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }

      const processingTime = Date.now() - startTime;
      const confidence = this.calculateConfidence(text);

      logger.info('OCR processing completed', {
        processingTime,
        confidence,
        textLength: text.length,
      });

      return {
        rawText: text,
        confidence,
        processingTime,
        language: this.language,
      };
    } catch (error) {
      logger.error('OCR processing failed:', error);
      throw error;
    }
  }

  private async extractTextFromImage(filePath: string): Promise<string> {
    try {
      // Preprocess image for better OCR accuracy
      const processedImagePath = await this.preprocessImage(filePath);

      const { data } = await Tesseract.recognize(processedImagePath, this.language, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            logger.debug(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      // Clean up processed image
      await fs.unlink(processedImagePath).catch(() => {});

      return data.text;
    } catch (error) {
      logger.error('Image OCR failed:', error);
      throw error;
    }
  }

  private async extractTextFromPDF(filePath: string): Promise<string> {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);

      // If PDF has extractable text, use it
      if (pdfData.text && pdfData.text.trim().length > 100) {
        return pdfData.text;
      }

      // Otherwise, PDF is likely scanned - convert to image and OCR
      logger.info('PDF appears to be scanned, using OCR...');
      // Note: In production, use pdf2image or similar library
      throw new Error('Scanned PDF OCR not implemented - use image upload instead');
    } catch (error) {
      logger.error('PDF text extraction failed:', error);
      throw error;
    }
  }

  private async preprocessImage(filePath: string): Promise<string> {
    const outputPath = `${filePath}_processed.png`;

    try {
      await sharp(filePath)
        .greyscale()
        .normalize()
        .sharpen()
        .threshold(128)
        .toFile(outputPath);

      return outputPath;
    } catch (error) {
      logger.error('Image preprocessing failed:', error);
      return filePath; // Return original if preprocessing fails
    }
  }

  extractInvoiceData(ocrText: string): ExtractedInvoiceData {
    const extracted: ExtractedInvoiceData = {};

    try {
      // Extract invoice number
      const invoiceNumberMatch = ocrText.match(/invoice\s*#?\s*:?\s*([A-Z0-9-]+)/i);
      if (invoiceNumberMatch) {
        extracted.invoiceNumber = invoiceNumberMatch[1].trim();
      }

      // Extract vendor name (usually at the top)
      const lines = ocrText.split('\n').filter(line => line.trim());
      if (lines.length > 0) {
        extracted.vendorName = lines[0].trim();
      }

      // Extract email
      const emailMatch = ocrText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
      if (emailMatch) {
        extracted.vendorEmail = emailMatch[1];
      }

      // Extract amount (look for total, amount due, etc.)
      const amountPatterns = [
        /total\s*:?\s*\$?\s*([\d,]+\.?\d*)/i,
        /amount\s*due\s*:?\s*\$?\s*([\d,]+\.?\d*)/i,
        /balance\s*due\s*:?\s*\$?\s*([\d,]+\.?\d*)/i,
      ];

      for (const pattern of amountPatterns) {
        const match = ocrText.match(pattern);
        if (match) {
          extracted.amount = parseFloat(match[1].replace(/,/g, ''));
          break;
        }
      }

      // Extract currency
      const currencyMatch = ocrText.match(/\b(USD|EUR|GBP|JPY|AUD|CAD|CHF|CNY|INR)\b/);
      if (currencyMatch) {
        extracted.currency = currencyMatch[1];
      } else {
        extracted.currency = 'USD'; // Default
      }

      // Extract dates
      const datePattern = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/g;
      const dates = ocrText.match(datePattern);
      if (dates && dates.length >= 1) {
        extracted.issueDate = this.parseDate(dates[0]);
        if (dates.length >= 2) {
          extracted.dueDate = this.parseDate(dates[1]);
        }
      }

      // Extract line items (simplified)
      extracted.lineItems = this.extractLineItems(ocrText);

      // Extract tax
      const taxMatch = ocrText.match(/tax\s*:?\s*\$?\s*([\d,]+\.?\d*)/i);
      if (taxMatch) {
        extracted.taxAmount = parseFloat(taxMatch[1].replace(/,/g, ''));
      }

      // Extract subtotal
      const subtotalMatch = ocrText.match(/subtotal\s*:?\s*\$?\s*([\d,]+\.?\d*)/i);
      if (subtotalMatch) {
        extracted.subtotal = parseFloat(subtotalMatch[1].replace(/,/g, ''));
      }

      logger.info('Invoice data extracted', {
        hasInvoiceNumber: !!extracted.invoiceNumber,
        hasAmount: !!extracted.amount,
        lineItemsCount: extracted.lineItems?.length || 0,
      });

      return extracted;
    } catch (error) {
      logger.error('Failed to extract invoice data:', error);
      return extracted;
    }
  }

  private extractLineItems(text: string): Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }> {
    const lineItems: Array<any> = [];

    // Look for table-like structures
    const lines = text.split('\n');
    
    for (const line of lines) {
      // Pattern: description quantity price total
      const match = line.match(/^(.+?)\s+(\d+)\s+\$?([\d,]+\.?\d*)\s+\$?([\d,]+\.?\d*)$/);
      
      if (match) {
        lineItems.push({
          description: match[1].trim(),
          quantity: parseInt(match[2]),
          unitPrice: parseFloat(match[3].replace(/,/g, '')),
          total: parseFloat(match[4].replace(/,/g, '')),
        });
      }
    }

    return lineItems;
  }

  private parseDate(dateString: string): Date {
    // Handle various date formats
    const formats = [
      /(\d{1,2})[-/](\d{1,2})[-/](\d{4})/, // MM/DD/YYYY or DD/MM/YYYY
      /(\d{1,2})[-/](\d{1,2})[-/](\d{2})/, // MM/DD/YY or DD/MM/YY
    ];

    for (const format of formats) {
      const match = dateString.match(format);
      if (match) {
        let year = parseInt(match[3]);
        if (year < 100) {
          year += 2000; // Assume 20xx for 2-digit years
        }
        return new Date(year, parseInt(match[1]) - 1, parseInt(match[2]));
      }
    }

    return new Date();
  }

  private calculateConfidence(text: string): number {
    // Simple confidence calculation based on text characteristics
    let confidence = 0.5;

    // Has reasonable length
    if (text.length > 100) confidence += 0.1;
    if (text.length > 500) confidence += 0.1;

    // Has numbers (invoices should have amounts)
    if (/\d+/.test(text)) confidence += 0.1;

    // Has currency symbols or amounts
    if (/\$|USD|EUR|GBP|total|amount/i.test(text)) confidence += 0.1;

    // Has date-like patterns
    if (/\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(text)) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  validateOCRResult(result: OCRResult): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];

    if (result.confidence < this.confidenceThreshold) {
      issues.push(`Low confidence score: ${result.confidence.toFixed(2)}`);
    }

    if (result.rawText.length < 50) {
      issues.push('Extracted text too short - possible OCR failure');
    }

    if (!/\d/.test(result.rawText)) {
      issues.push('No numbers detected - may not be an invoice');
    }

    return {
      isValid: issues.length === 0,
      issues,
    };
  }
}

export default new OCRService();
