/**
 * @description Printed Form-XVII chit receipt paper.
 */
import { amountInWords, formatSlipMoney, type ChitReceiptSlipData } from './chitReceiptModel';

export default function ChitReceiptSlip({ data }: { data: ChitReceiptSlipData }) {
  const phone = data.company.companyPhone ? `Phone: ${data.company.companyPhone}` : '';
  const addressLine = [data.company.companyAddress, phone].filter(Boolean).join(', ');

  return (
    <article className="chit-receipt-slip">
      <header className="chit-receipt-slip-head">
        <img src={data.company.logoUrl} alt="" />
        <div>
          <h2>{data.company.companyName}</h2>
          {addressLine ? <p>{addressLine}</p> : null}
        </div>
      </header>

      <h3>{data.title}</h3>

      <div className="chit-receipt-slip-meta">
        <div>
          <p>
            <span>Bill No :</span> {data.billNo}
          </p>
          <p>
            <span>TR Date :</span> {data.trDate}
          </p>
        </div>
        <div>
          <p>
            <span>Bill Date :</span> {data.billDate}
          </p>
          <p>
            <span>TR No :</span> {data.trNo}
          </p>
        </div>
        <div className="chit-receipt-slip-copy">
          <strong>ORIGINAL</strong>
          <em>{data.copyLabel}</em>
        </div>
      </div>

      <section className="chit-receipt-slip-party">
        <p className="chit-receipt-slip-party-title">Subscriber :</p>
        <div className="chit-receipt-slip-party-grid">
          <div>
            <p>
              <span>Name :</span> {data.subscriberName}
            </p>
            <p>
              <span>Address :</span> {data.subscriberAddress}
            </p>
          </div>
          <div>
            <p>
              <span>Group :</span> {data.groupLabel}
            </p>
            <p>
              <span>Ticket No. :</span> {data.ticketNo}
            </p>
            <p>
              <span>Members :</span> {data.members}
            </p>
          </div>
        </div>
      </section>

      <table className="chit-receipt-slip-table">
        <thead>
          <tr>
            <th colSpan={2}>Chit Receipt Form-XVII</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div>
                <span>Status:</span>
                <b>{data.status}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Dividend:</span>
                <b>{formatSlipMoney(data.dividend)}</b>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div>
                <span>Previous Dues:</span>
                <b>{formatSlipMoney(data.previousDues)}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Bonus:</span>
                <b>{formatSlipMoney(data.bonus)}</b>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div>
                <span>Current Inst.:</span>
                <b>{data.currentInst}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Subscription:</span>
                <b>{formatSlipMoney(data.subscription)}</b>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div>
                <span>Arrears Inst.:</span>
                <b>{data.arrearsInst}</b>
              </div>
            </td>
            <td>
              <div>
                <span>I.C. Charges:</span>
                <b>{formatSlipMoney(data.icCharges)}</b>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div>
                <span>Current Due:</span>
                <b>{formatSlipMoney(data.currentDue)}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Bank Charges:</span>
                <b>{formatSlipMoney(data.bankCharges)}</b>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <div>
                <span>Arrears:</span>
                <b>{formatSlipMoney(data.arrears)}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Others:</span>
                <b>{formatSlipMoney(data.others)}</b>
              </div>
            </td>
          </tr>
          <tr className="is-total">
            <td>
              <div>
                <span>Total:</span>
                <b>{formatSlipMoney(data.dueTotal)}</b>
              </div>
            </td>
            <td>
              <div>
                <span>Total Received:</span>
                <b>{formatSlipMoney(data.totalReceived)}</b>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <p className="chit-receipt-slip-words">
        <strong>Total (in words):</strong> {amountInWords(data.totalReceived)}
      </p>
      <p className="chit-receipt-slip-note">
        (Payment will be considered as realized only after the cheque is cleared. Subject to {data.company.companyName} jurisdiction.)
      </p>

      <div className="chit-receipt-slip-cheque">
        <p>
          <span>Cheque No:</span> {data.chequeNo}
        </p>
        <p>
          <span>Date:</span> {data.chequeDate}
        </p>
        <p>
          <span>Bank Drawn On:</span> {data.bankDrawnOn}
        </p>
        <p>
          <span>Place:</span> {data.chequePlace}
        </p>
      </div>

      <p className="chit-receipt-slip-thanks">
        Received with thanks from <strong>{data.subscriberName}</strong>
      </p>

      <footer className="chit-receipt-slip-foot">
        <div>
          <p>Subscriber: {data.subscriberName}</p>
          <p>Collection Agent: {data.collectionAgent}</p>
        </div>
        <div className="chit-receipt-slip-sign">
          <strong>For {data.company.companyName}</strong>
          <span>Authorised Signatory</span>
        </div>
      </footer>
    </article>
  );
}
