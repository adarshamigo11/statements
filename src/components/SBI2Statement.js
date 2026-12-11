import React from "react";

// SBI2 — modern JasperReports/OpenPDF "Account Summary" statement (preview).
// Header/info area is absolutely positioned on the same pt grid the PDF export
// uses (K = px per pt), so preview and PDF stay visually consistent.

const K = 1.3333; // px per pt (96dpi)
const IND = "#5452AA";
const PURP = "#6F17BD";
const LBL = "#5a5a5a";
const VAL = "#222222";
const px = (pt) => `${pt * K}px`;

export default function SBI2Statement({ cfg, data }) {
  const c = (k, d) => (cfg[k] != null && cfg[k] !== "" ? cfg[k] : d);
  const acc = cfg.accountNumber || "";
  const salutedName = cfg.salutation ? `${cfg.salutation}  ${cfg.holderName || ""}` : (cfg.holderName || "");
  const addr = (cfg.address || "").split("\n").map((l) => l.trim()).filter((l) => l && l !== ".");
  const branchAddr = (cfg.branchAddress || "ANAND RESIDENCY, A.B. ROAD,\nBIAORA, DISTRICT RAJGARH,\nMADHYA PRADESH,")
    .split("\n").map((l) => l.trim());

  const A = ({ x, y, w, children, style }) => (
    <div style={{ position: "absolute", left: px(x), top: px(y), width: w ? px(w) : undefined, ...style }}>{children}</div>
  );
  const ICON_BBOX = {
    person: [37.4, 94.4, 16.2, 16.2], email: [38.75, 124.2, 13.5, 10.6],
    place: [38.45, 160.5, 14.15, 17.25], event: [40.5, 205.7, 12.0, 13.55],
    wallet: [35.95, 322.0, 15.95, 15.05], bank: [34.9, 424.45, 15.55, 15.75],
    place_r: [322.45, 142.5, 14.15, 17.25], bank_r: [319.9, 195.45, 15.55, 15.75],
    description: [321.4, 325.45, 16.35, 16.35], personadd: [321.0, 423.0, 16.6, 11.5],
  };
  const Icon = ({ n }) => {
    const b = ICON_BBOX[n]; if (!b) return null;
    return <img src={`/sbi2/${n}.png`} alt="" crossOrigin="anonymous"
      style={{ position: "absolute", left: px(b[0]), top: px(b[1]), width: px(b[2]), height: px(b[3]) }} />;
  };
  const Sep = ({ x, y0, y1 }) => (
    <div style={{ position: "absolute", left: px(x), top: px(y0), width: "1.6px", height: px(y1 - y0), background: PURP }} />
  );
  const lbl = { color: LBL, fontSize: px(10) };
  const val = { color: VAL, fontSize: px(10) };

  const balances = [
    ["Clear Balance", `${data.openingBalance}CR`],
    ["Uncleared Amount", "0.00"],
    ["+MOD Bal", "0.00"],
    ["Lien", "0.0"],
    ["Limit", "0.00"],
    ["Monthly Avg Balance", "0.00"],
    ["Interest Rate", `${c("interestRate", "2.50")} % p.a.`],
    ["Drawing Power", "0.00"],
    ["Account open Date", c("accountOpenDate", "09/05/2022")],
  ];
  const rightTop = [
    ["Branch Code", c("branchCode", "10808"), 174.8],
    ["Branch Name", c("branchName", "Biaora"), 191.8],
    ["Branch Email ID", c("branchEmail", "SBI.10808@SBI.CO.IN"), 209.8],
    ["Branch Phone", c("branchPhone", "9425019585"), 228.8],
    ["CIF Number", c("cif", "92450419717"), 255.8],
    ["Account Number", acc, 273.8],
    ["Product", c("product", "-"), 291.8],
    ["IFSC Code", c("ifsc", "SBIN0010808"), 311.8],
    ["Currency", c("currency", "INR"), 333.8],
    ["Account Status", c("accountStatus", "OPEN"), 353.8],
    ["CKYCR Number", c("ckyc", ""), 375.8],
    ["MICR Code", c("micr", ""), 394.8],
    ["Nominee Name", c("nominee", "XXXXXXXXXX"), 420.8],
  ];

  return (
    <div className="bg-white" style={{ width: px(595), fontFamily: "Arial, 'Liberation Sans', 'Helvetica Neue', Helvetica, sans-serif", color: VAL, position: "relative" }}>
      {/* ===== Info area (absolute on pt grid) ===== */}
      <div style={{ position: "relative", height: px(488) }}>
        {/* band */}
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: px(54), background: IND, borderBottom: "1px solid #000", boxSizing: "border-box" }} />
        <img src="/sbi2-logo.png" alt="SBI" crossOrigin="anonymous"
          style={{ position: "absolute", left: px(34.94), top: px(3.19), width: px(106.62), height: px(35.62) }} />
        <A x={524} y={13.8}><span style={{ color: "#fff", fontSize: px(10) }}>Welcome:</span></A>
        <A x={478} y={29.8}><span style={{ color: "#fff", fontSize: px(10) }}>{salutedName}</span></A>
        <A x={34} y={38}><span style={{ color: "#fff", fontSize: px(12) }}>Account Summary</span></A>
        <div style={{ position: "absolute", left: px(243), top: px(15), width: px(115), height: px(22), border: "1px solid #fff", borderRadius: "3px", boxSizing: "border-box" }} />
        <img src="/sbi2/event_white.png" alt="" crossOrigin="anonymous" style={{ position: "absolute", left: px(247.5), top: px(21), width: px(13), height: px(13) }} />
        <A x={269} y={22}><span style={{ color: "#fff", fontSize: px(10) }}>As on {data.endDateDMY}</span></A>

        <div style={{ position: "absolute", left: 0, top: px(54), width: "100%", textAlign: "center", color: "#000", fontSize: px(12) }}>
          STATEMENT OF ACCOUNT
        </div>
        <div style={{ position: "absolute", left: px(32), top: px(81.5), width: px(534), height: "1px", background: "#CCCCCC" }} />

        {/* LEFT column */}
        <Icon n="person" /><Sep x={63} y0={89} y1={103} />
        <A x={66} y={89}><span style={{ fontSize: px(12) }}>{salutedName}</span></A>
        <Icon n="email" /><Sep x={63} y0={113} y1={127} />
        <A x={65} y={116}><span style={lbl}>{c("email", "")}</span></A>
        <Icon n="place" /><Sep x={63} y0={145} y1={197} />
        {addr.slice(0, 5).map((l, i) => <A key={i} x={67} y={148 + i * 10.5}><span style={lbl}>{l}</span></A>)}
        <Icon n="event" /><Sep x={63} y0={199} y1={213} />
        <A x={68} y={201}><span style={lbl}>Date of Statement</span></A>
        <A x={199} y={201}><span style={lbl}>:</span></A>
        <A x={207} y={201}><span style={val}>{data.endDateDMY}</span></A>

        <Icon n="wallet" /><Icon n="bank" /><Sep x={63} y0={227} y1={432} />
        {balances.map(([k, v], i) => (
          <React.Fragment key={i}>
            <A x={65} y={230 + i * 21.4}><span style={lbl}>{k}</span></A>
            <A x={199} y={230 + i * 21.4}><span style={lbl}>:</span></A>
            <A x={208} y={230 + i * 21.4}><span style={val}>{v}</span></A>
          </React.Fragment>
        ))}

        {/* RIGHT column */}
        <Icon n="place_r" /><Sep x={343} y0={86} y1={160} />
        <A x={348} y={88}><span style={{ fontSize: px(14), color: "#00B7FF" }}>State Bank of India</span></A>
        <A x={348} y={109}><span style={lbl}>{c("branchName", "Biaora")}</span></A>
        {branchAddr.map((l, i) => <A key={i} x={348} y={134 + i * 9.9}><span style={lbl}>{l}</span></A>)}
        <Icon n="bank_r" /><Sep x={343} y0={172} y1={240} />
        <Icon n="description" /><Sep x={343} y0={253} y1={400} />
        <Icon n="personadd" /><Sep x={343} y0={417} y1={431} />
        {rightTop.map(([k, v, y], i) => (
          <React.Fragment key={i}>
            <A x={348} y={y}><span style={lbl}>{k}</span></A>
            <A x={442} y={y}><span style={lbl}>:</span></A>
            <A x={451} y={y}><span style={val}>{v}</span></A>
          </React.Fragment>
        ))}

        <div style={{ position: "absolute", left: 0, top: px(459.8), width: "100%", textAlign: "center", fontSize: px(10) }}>
          Statement From : {data.startDateDMY} to {data.endDateDMY}
        </div>
      </div>

      {/* ===== Transaction table (reference: inset 20pt, header 37pt, rows 31pt, footer 30pt) ===== */}
      <table style={{ width: px(555), marginLeft: px(20), borderCollapse: "collapse", fontSize: px(8), tableLayout: "fixed", marginTop: px(2) }}>
        <colgroup>
          {[55, 55, 150, 50, 80, 80, 85].map((w, i) => <col key={i} style={{ width: px(w) }} />)}
        </colgroup>
        <thead>
          <tr style={{ height: px(37) }}>
            {["Value Date", "Post Date", "Details", "Ref No/Cheque No", "₹ Debit", "₹ Credit", "Balance"].map((h, i) => (
              <th key={i} style={{ background: IND, color: "#fff", fontWeight: 700, fontSize: px(10), padding: "1px 2px", textAlign: "center", verticalAlign: "middle", border: `1px solid ${IND}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r, i) => (
            <tr key={i} style={{ height: px(31) }}>
              <td style={tdC}>{r.valueDate}</td>
              <td style={tdC}>{r.postDate}</td>
              <td style={tdL}>{r.description.split("\n").map((l, j) => <div key={j}>{l}</div>)}</td>
              <td style={tdC}>{r.ref}</td>
              <td style={tdC}>{r.debit}</td>
              <td style={tdC}>{r.credit}</td>
              <td style={tdC}>{r.balance}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {/* Reference closes the table with a solid indigo bar (empty cells). */}
          <tr style={{ height: px(30) }}>
            {[55, 55, 150, 50, 80, 80, 85].map((_, i) => (
              <td key={i} style={{ background: IND, border: `1px solid ${IND}` }} />
            ))}
          </tr>
        </tfoot>
      </table>

      {/* ===== Summary + disclaimer ===== */}
      <div style={{ padding: `${px(10)} ${px(34)}` }}>
        <div style={{ color: IND, fontWeight: 700, fontSize: px(10), marginBottom: px(8) }}>
          Statement Summary : {data.startDateDMY} To {data.endDateDMY}
        </div>
        {[
          ["Brought Forward", `${data.openingBalance}CR`],
          ["Total Debits", data.totalDebit],
          ["Total Credits", data.totalCredit],
          ["Closing Balance", `${data.closingBalance}CR`],
          ["Dr Count", String(data.drCount)],
          ["Cr Count", String(data.crCount)],
        ].map(([k, v], i) => (
          <div key={i} style={{ display: "flex", fontSize: px(9), lineHeight: 1.7 }}>
            <span style={{ width: px(115), color: LBL }}>{k}</span>
            <span style={{ width: px(8), color: LBL }}>:</span>
            <span style={val}>{v}</span>
          </div>
        ))}
        <div style={{ marginTop: px(12), fontSize: px(8), color: LBL, lineHeight: 1.6 }}>
          <div>Please do not share your ATM, Debit/Credit Card number, PIN (Personal Identification number ), OTP (One-Time Password), Username or Password with anyone via email, SMS, phone call, or any other medium. Bank never asks for such information.</div>
          <div>If your account is operated by a Power of Attorney holder, please review the transactions with extra care.</div>
          <div>This is a computer generated statement and does not require a signature.</div>
        </div>
      </div>
    </div>
  );
}

const tdBase = { border: "1px solid #b8b8b8", padding: "5px 5px", verticalAlign: "top" };
const tdC = { ...tdBase, textAlign: "center" };
const tdL = { ...tdBase, textAlign: "left", wordBreak: "break-word" };
const tdR = { ...tdBase, textAlign: "right" };
