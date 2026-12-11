import React from "react";

function Row({ label, value, sub }) {
  return (
    <div>
      <div style={{ display: "flex", fontSize: 11, lineHeight: "16px", padding: "1px 0" }}>
        <div style={{ width: 220, color: "#111", flexShrink: 0 }}>{label}</div>
        <div style={{ color: "#111", whiteSpace: "pre-wrap" }}>:{value}</div>
      </div>
      {sub && (
        <div style={{ fontSize: 11, lineHeight: "16px", padding: "1px 0", color: "#111" }}>
          {sub}
        </div>
      )}
    </div>
  );
}

export default function SBIStatement({ cfg, data }) {
  const today = new Date();
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const todayStr = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

  const addressLines = (cfg.address || "").split("\n");
  const addressValue = (
    <>
      {addressLines[0]}
      {addressLines.slice(1).map((ln, i) => (
        <div key={i} style={{ paddingLeft: 2 }}>{ln.trim() === "" ? "." : ln}</div>
      ))}
    </>
  );

  const nameDisplay = cfg.salutation
    ? `${cfg.salutation}  ${cfg.holderName}`
    : cfg.holderName;

  return (
    <div
      className="bg-white text-black"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "15mm 14mm",
        fontFamily: "Helvetica, Arial, sans-serif",
        color: "#111",
      }}
    >
      {/* SBI logo */}
      <div style={{ marginBottom: 24 }}>
        <img src="/sbi-logo.png" alt="SBI" style={{ width: 180, height: "auto", display: "block" }} crossOrigin="anonymous" />
      </div>

      {/* Account info block */}
      <div style={{ marginBottom: 18 }}>
        <Row label="Account Name" value={nameDisplay} />
        <div style={{ display: "flex", fontSize: 11, lineHeight: "16px", padding: "1px 0" }}>
          <div style={{ width: 220, flexShrink: 0 }}>Address</div>
          <div>: {addressValue}</div>
        </div>
        <Row label="Date" value={todayStr} />
        <Row label="Account Number" value={cfg.accountNumber} />
        <Row label="Account Description" value={cfg.accountDescription || "REGULAR SB CHQ-INDIVIDUALS"} />
        <Row label="Branch" value={cfg.branch} />
        <Row label="Drawing Power" value="0.00" />
        <Row label="Interest Rate(% p.a.)" value={cfg.interestRate} />
        <Row label="MOD Balance" value="0.00" />
        <Row label="CIF No." value={cfg.cif} />
        <Row label="CKYCR Number" value={cfg.ckyc} />
        <Row label="IFS Code" sub="(Indian Financial System)" value={cfg.ifsc} />
        <Row label="MICR Code" sub="(Magnetic Ink Character Recognition)" value={cfg.micr} />
        <Row label="Nomination Registered" value={cfg.nomination} />
        <Row label={`Balance as on ${data.startDate}`} value={data.openingBalance} />
      </div>

      {/* Heading — regular weight in the original SBI statement */}
      <div style={{ fontSize: 15, fontWeight: 400, color: "#111", margin: "18px 0 8px" }}>
        Account Statement from {data.startDate} to {data.endDate}
      </div>

      {/* Transactions */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 11.3,
          tableLayout: "fixed",
        }}
      >
        <colgroup>
          <col style={{ width: "9%" }} />
          <col style={{ width: "9%" }} />
          <col style={{ width: "28%" }} />
          <col style={{ width: "15%" }} />
          <col style={{ width: "11%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "16%" }} />
        </colgroup>
        <thead>
          <tr>
            {["Txn Date","Value Date","Description","Ref No./Cheque No.","Debit","Credit","Balance"].map((h, i) => (
              <th
                key={i}
                style={{
                  border: "1px solid #000",
                  padding: "4px 4px",
                  fontWeight: 700,
                  textAlign: i >= 4 ? "right" : "left",
                  verticalAlign: "top",
                  background: "#fff",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r, i) => (
            <tr key={i}>
              <td style={cellStyle("right")}>{r.txnDate}</td>
              <td style={cellStyle("right")}>{r.valueDate}</td>
              <td style={cellStyle("left", true)}>{r.description}</td>
              <td style={cellStyle("left", true)}>{r.ref}</td>
              <td style={cellStyle("right")}>{r.debit}</td>
              <td style={cellStyle("right")}>{r.credit}</td>
              <td style={cellStyle("right")}>{r.balance}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Footer disclaimer */}
      <div style={{ marginTop: 14, fontSize: 10.5, lineHeight: "15px", color: "#111" }}>
        <div style={{ paddingLeft: 4 }}>
          Please do not share your ATM, Debit/Credit card number, PIN (Personal Identification Number) and OTP (One Time Password)
        </div>
        <div style={{ paddingLeft: 4 }}>
          with anyone over mail, SMS, phone call or any other media. Bank never asks for such information.
        </div>
        <div style={{ marginTop: 14, paddingLeft: 4 }}>
          **This is a computer generated statement and does not require a signature.
        </div>
      </div>
    </div>
  );
}

function cellStyle(align, wrap) {
  return {
    border: "1px solid #000",
    padding: "4px 4px",
    textAlign: align,
    verticalAlign: "top",
    wordBreak: wrap ? "break-all" : "normal",
  };
}
