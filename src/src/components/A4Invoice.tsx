import { DocFooter, DocHero, DocRunningHead } from "@/components/DocumentChrome";
import {
  invoiceTotals,
  longDate,
  money,
  paginateInvoice,
  tourDuration,
  tourPeriod,
  type Invoice,
  type Itinerary,
} from "@/lib/itinerary";

function BankGrid({ inv }: { inv: Invoice }) {
  const cells = [
    { label: "Bank", value: inv.bankName },
    { label: "Account Name", value: inv.accountName },
    { label: "Account No.", value: inv.accountNumber },
    { label: "SWIFT", value: inv.swift },
  ].filter((c) => c.value && c.value.trim());

  if (cells.length === 0) return null;

  return (
    <div className="inv-bank" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
      {cells.map((cell) => (
        <div className="inv-bank-cell" key={cell.label}>
          <div className="inv-bank-label">{cell.label}</div>
          <div className="inv-bank-value">{cell.value}</div>
        </div>
      ))}
    </div>
  );
}

export function A4Invoice({ itinerary }: { itinerary: Itinerary }) {
  const inv = itinerary.invoice;
  const t = invoiceTotals(inv);
  const period = tourPeriod(itinerary.startDate, itinerary.endDate);
  const duration = tourDuration(itinerary.startDate, itinerary.endDate);
  const pages = paginateInvoice(inv.lines);
  const hasTerms = Boolean(inv.terms && inv.terms.trim());

  return (
    <div className="etc-doc">
      {pages.map((page, pageIndex) => {
        const isFirst = pageIndex === 0;
        const isLast = pageIndex === pages.length - 1;

        return (
          <article className="etc-page" key={pageIndex}>
            <div className="etc-page-inner">
              {isFirst ? (
                <>
                  <DocHero
                    eyebrow="Tax Invoice"
                    title="Invoice"
                    preparedFor={inv.billTo || itinerary.clientName || "Valued Guest"}
                    facts={[
                      { label: "Invoice No.", value: inv.number, accent: true },
                      { label: "Tour Reference", value: itinerary.reference },
                      { label: "Issued", value: longDate(inv.issueDate) },
                      { label: "Due", value: longDate(inv.dueDate) },
                    ]}
                  />

                  <div className="inv-title-row">
                    <p className="inv-title-sub">
                      Issued against tour reference {itinerary.reference} — {itinerary.tourName}
                    </p>
                    {inv.status && <span className="inv-status">{inv.status}</span>}
                  </div>

                  <div className="inv-parties">
                    <div className="inv-panel">
                      <span className="inv-panel-label">Billed To</span>
                      <div className="inv-panel-name">
                        {inv.billTo || itinerary.clientName || "Valued Guest"}
                      </div>
                      {inv.billToAddress && <div className="inv-panel-lines">{inv.billToAddress}</div>}
                    </div>

                    <div className="inv-panel inv-panel--accent">
                      <span className="inv-panel-label">Tour Details</span>
                      <dl className="inv-kv">
                        <dt>Tour</dt>
                        <dd>{itinerary.tourName}</dd>
                        <dt>Travel Period</dt>
                        <dd>{period}</dd>
                        <dt>Duration</dt>
                        <dd>{duration}</dd>
                        <dt>Guests</dt>
                        <dd>{itinerary.pax || "To be advised"}</dd>
                      </dl>
                    </div>
                  </div>
                </>
              ) : (
                <DocRunningHead
                  title={`Invoice ${inv.number}`}
                  meta={`${itinerary.reference} · continued`}
                />
              )}

              {page.lines.length > 0 && (
                <table className="inv-table">
                  <thead>
                    <tr>
                      <th style={{ width: "8mm" }}>#</th>
                      <th>Description</th>
                      <th className="inv-num" style={{ width: "16mm" }}>
                        Qty
                      </th>
                      <th className="inv-num" style={{ width: "28mm" }}>
                        Unit Price
                      </th>
                      <th className="inv-num" style={{ width: "30mm" }}>
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.lines.map((line, i) => (
                      <tr key={line.id}>
                        <td>{String(page.startIndex + i + 1).padStart(2, "0")}</td>
                        <td>
                          <div className="inv-item-title">{line.description}</div>
                          {line.note && <div className="inv-item-note">{line.note}</div>}
                        </td>
                        <td className="inv-num">{line.qty}</td>
                        <td className="inv-num">{money(line.unitPrice, inv.currency)}</td>
                        <td className="inv-num">{money(line.qty * line.unitPrice, inv.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {!isLast && <p className="inv-continued">Continued on page {pageIndex + 2}</p>}

              {isLast && (
                <>
                  <div className={`inv-summary${hasTerms ? "" : " inv-summary--no-terms"}`}>
                    {hasTerms && (
                      <div className="inv-terms">
                        <span className="inv-terms-title">Payment Terms</span>
                        <p className="inv-terms-text">{inv.terms}</p>
                      </div>
                    )}

                    <div className="inv-totals">
                      <div className="inv-total-row">
                        <span>Subtotal</span>
                        <span>{money(t.subtotal, inv.currency)}</span>
                      </div>
                      {t.discount > 0 && (
                        <div className="inv-total-row">
                          <span>Discount</span>
                          <span>− {money(t.discount, inv.currency)}</span>
                        </div>
                      )}
                      {inv.taxRate > 0 && (
                        <div className="inv-total-row">
                          <span>Tax / VAT ({inv.taxRate}%)</span>
                          <span>{money(t.tax, inv.currency)}</span>
                        </div>
                      )}
                      <div className="inv-total-row inv-total-grand">
                        <span>Total Due</span>
                        <span>{money(t.total, inv.currency)}</span>
                      </div>
                      {t.paid > 0 && (
                        <>
                          <div className="inv-total-row">
                            <span>Deposit Received</span>
                            <span>− {money(t.paid, inv.currency)}</span>
                          </div>
                          <div className="inv-total-row inv-balance">
                            <span>Balance Payable</span>
                            <span>{money(t.balance, inv.currency)}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <BankGrid inv={inv} />

                  <div className="inv-sign">
                    {inv.thanksNote && inv.thanksNote.trim() && (
                      <p className="inv-thanks">
                        {inv.thanksNote.replaceAll("{invoice}", inv.number)}
                      </p>
                    )}
                    <div className="inv-sign-block">
                      <div className="inv-sign-line" />
                      <div className="inv-sign-caption">Authorised Signature</div>
                    </div>
                  </div>

                </>
              )}

              <DocFooter page={pageIndex + 1} pages={pages.length} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
