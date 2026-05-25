import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#a78bfa";

const ABI = [
  { name: "endorse", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "skill", type: "string" }, { name: "comment", type: "string" }], outputs: [] },
  { name: "getEndorsement", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "from", type: "address" }, { name: "to", type: "address" }, { name: "skill", type: "string" }, { name: "comment", type: "string" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyGiven", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getReceivedFor", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "getSkills", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "string[]" }] },
  { name: "totalEndorsements", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Endorsement = { from: string; to: string; skill: string; comment: string; createdAt: bigint };

function EndorsementCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getEndorsement", args: [id] });
  if (!data) return null;
  const e = data as Endorsement;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700, color: ACCENT }}>{e.skill}</span>
        <span style={{ fontSize: 11, color: "#64748b" }}>{new Date(Number(e.createdAt) * 1000).toLocaleDateString()}</span>
      </div>
      {e.comment && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{e.comment}</div>}
      <div style={{ fontSize: 12, color: "#64748b" }}>From: {e.from.slice(0, 12)}... → To: {e.to.slice(0, 12)}...</div>
    </div>
  );
}

function ProfileView({ address }: { address: string }) {
  const { data: skills } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSkills", args: [address as `0x${string}`] });
  const { data: received } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceivedFor", args: [address as `0x${string}`] });
  return (
    <div>
      {(skills as string[])?.length > 0 && (
        <div style={{ ...s.card, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>Skills Endorsed</div>
          <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8 }}>
            {(skills as string[]).map((sk, i) => <span key={i} style={{ padding: "4px 12px", borderRadius: 20, background: ACCENT + "22", color: ACCENT, fontSize: 13 }}>{sk}</span>)}
          </div>
        </div>
      )}
      {(received as bigint[])?.map(id => <EndorsementCard key={id.toString()} id={id} />)}
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"received" | "given" | "endorse" | "lookup">("received");
  const [form, setForm] = useState({ to: "", skill: "", comment: "" });
  const [lookupAddr, setLookupAddr] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived" });
  const { data: myGiven } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyGiven" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEndorsements" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>💜 TrustRing</div><div style={{ fontSize: 13, color: "#64748b" }}>Skill endorsements on-chain • {total?.toString() ?? 0} endorsements</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to endorse skills</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "received")} onClick={() => setTab("received")}>Received</button>
            <button style={s.tab(tab === "given")} onClick={() => setTab("given")}>Given</button>
            <button style={s.tab(tab === "lookup")} onClick={() => setTab("lookup")}>Lookup</button>
            <button style={s.tab(tab === "endorse")} onClick={() => setTab("endorse")}>Endorse</button>
          </div>
          {tab === "received" && (
            <div>
              {address && <ProfileView address={address} />}
              {!(myReceived as bigint[])?.length && <div style={{ color: "#64748b", padding: 20 }}>No endorsements received yet</div>}
            </div>
          )}
          {tab === "given" && (
            <div>{(myGiven as bigint[])?.length ? (myGiven as bigint[]).map(id => <EndorsementCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>You haven't endorsed anyone yet</div>}</div>
          )}
          {tab === "lookup" && (
            <div>
              <div style={{ ...s.card, marginBottom: 16 }}>
                <label style={s.label}>Look up an address</label>
                <input style={{ ...s.input, marginBottom: 0 }} value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x..." />
              </div>
              {lookupAddr.startsWith("0x") && lookupAddr.length === 42 && <ProfileView address={lookupAddr} />}
            </div>
          )}
          {tab === "endorse" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Endorse a Skill</div>
              <label style={s.label}>Address to Endorse</label>
              <input style={s.input} value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Skill</label>
              <input style={s.input} value={form.skill} onChange={e => setForm({ ...form, skill: e.target.value })} placeholder="Solidity, React, UX Design..." />
              <label style={s.label}>Comment (optional)</label>
              <input style={s.input} value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} placeholder="Why are you endorsing this skill?" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "endorse", args: [form.to as `0x${string}`, form.skill, form.comment] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Endorsing..." : "Endorse 💜"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
