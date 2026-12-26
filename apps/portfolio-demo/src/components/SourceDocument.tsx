import type { ReactNode } from 'react';
import { copy } from '../data/copy';
import { bandOf, confidence } from '../data/reviewScenario';

// A value in the document that a field was extracted from.
function Src({ path, children }: { path: string; children: ReactNode }) {
  const score = confidence[path];
  return (
    <mark data-source={path} className={`src band-${bandOf(score ?? 1)}`} tabIndex={-1}>
      {children}
    </mark>
  );
}

const lines = [
  ['Sensor module SM-40', '24', '310.00', '7,440.00'],
  ['Calibration service', '16', '185.00', '2,960.00'],
  ['Field installation', '3', '2,200.00', '6,600.00'],
] as const;
const columns = ['description', 'quantity', 'unitPrice', 'amount'] as const;

/* The document text below is fictional sample content, not UI copy. */
export function SourceDocument() {
  return (
    <div className="doc-pane" aria-label={copy.review.documentLabel}>
      <article className="page">
        <header className="letterhead">
          <div>
            <strong>
              <Src path="supplierName">Halden Instruments Ltd.</Src>
            </strong>
            <p>
              <Src path="supplierAddress">418 Foundry Row, Portland, OR 97209</Src>
            </p>
          </div>
          <div className="doc-title">INVOICE</div>
        </header>
        <dl className="meta">
          <dt>Invoice no.</dt>
          <dd>
            <Src path="invoiceNumber">INV-20418</Src>
          </dd>
          <dt>Date of issue</dt>
          <dd>
            <Src path="issueDate">14 January 2027</Src>
          </dd>
          <dt>Your order</dt>
          <dd className="smudged">
            <Src path="poNumber">PO-7731B</Src>
          </dd>
          <dt>Delivered</dt>
          <dd>
            <Src path="dueDate">22 January 2027</Src>
          </dd>
        </dl>
        <section className="billto">
          <h3>Bill to</h3>
          <p>
            <Src path="buyerName">Calloway Freight Systems</Src>
            <br />
            <Src path="buyerAddress">77 Quay Street, Oakland, CA 94607</Src>
          </p>
        </section>
        <table className="items">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((cells, row) => (
              <tr key={cells[0]}>
                {cells.map((cell, column) => (
                  <td key={columns[column]}>
                    <Src path={`lineItems.${row}.${columns[column]}`}>{cell}</Src>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <footer className="page-number">{copy.review.page(1)}</footer>
      </article>

      <article className="page">
        <dl className="totals">
          <dt>Subtotal</dt>
          <dd>
            <Src path="subtotal">17,000.00</Src>
          </dd>
          <dt>Sales tax</dt>
          <dd>
            <Src path="tax">1,640.00</Src>
          </dd>
          <dt>
            Total due (<Src path="currency">USD</Src>)
          </dt>
          <dd className="grand">
            <Src path="total">18,640.00</Src>
          </dd>
        </dl>
        <section className="terms">
          <h3>Payment</h3>
          <p>
            Terms: <Src path="paymentTerms">Net 45</Src>. Payment is due no later than 28 February
            2027. Late balances accrue interest at 1.5% per month.
          </p>
          <p>
            Send remittance advice to <Src path="remitEmail">remit@halden.example</Src>.
          </p>
        </section>
        <footer className="page-number">{copy.review.page(2)}</footer>
      </article>
    </div>
  );
}
