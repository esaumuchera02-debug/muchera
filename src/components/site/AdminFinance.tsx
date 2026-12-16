import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, Building2, Plus, ReceiptText, TrendingUp, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const db = supabase as unknown as { from: (table: string) => any };
const money = (value: number) => `KES ${Math.round(value).toLocaleString("en-KE")}`;
type Supplier = { id: string; name: string; category: string; phone: string | null; email: string | null; is_active: boolean };
type Expense = { id: string; description: string; category: string; amount_kes: number; incurred_on: string; supplier_id: string | null; project_id: string | null; print_order_id: string | null; notes: string };
type Project = { id: string; title: string; service_slug: string };
type PrintOrderOption = { id: string; order_number: string };
type Payment = { amount: number; project_id?: string; paid_at?: string | null };

export function AdminFinance() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"overview" | "expenses" | "suppliers">("overview");
  const [showExpense, setShowExpense] = useState(false);
  const [showSupplier, setShowSupplier] = useState(false);
  const [expense, setExpense] = useState({ description: "", category: "materials", amount: "", incurred_on: new Date().toISOString().slice(0,10), supplier_id: "", project_id: "", print_order_id: "", notes: "" });
  const [supplier, setSupplier] = useState({ name: "", category: "other", phone: "", email: "", notes: "" });
  const [error, setError] = useState("");
  const suppliers = useQuery({ queryKey:["studio-suppliers"], queryFn:async()=>{const {data,error}=await db.from("studio_suppliers").select("id,name,category,phone,email,is_active").order("name");if(error)throw error;return (data??[]) as Supplier[];} });
  const expenses = useQuery({ queryKey:["studio-expenses"], queryFn:async()=>{const {data,error}=await db.from("studio_expenses").select("*").order("incurred_on",{ascending:false}).limit(500);if(error)throw error;return (data??[]) as Expense[];} });
  const projects = useQuery({ queryKey:["studio-finance-projects"], queryFn:async()=>{const {data,error}=await supabase.from("client_projects").select("id,title,service_slug");if(error)throw error;return data as Project[];} });
  const printOrders = useQuery({ queryKey:["studio-finance-print-order-options"], queryFn:async()=>{const {data,error}=await db.from("print_orders").select("id,order_number").order("created_at",{ascending:false}).limit(200);if(error)throw error;return (data??[]) as PrintOrderOption[];} });
  const revenue = useQuery({ queryKey:["studio-collected-revenue"], queryFn:async()=>{
    const [projectPayments,printPayments,offerPayments,walkInPayments,walkInCashSales]=await Promise.all([
      db.from("project_payments").select("amount,project_id,paid_at").eq("status","paid"),
      db.from("print_order_payments").select("amount,paid_at").eq("status","paid"),
      db.from("custom_offer_payments").select("amount,paid_at").eq("status","paid"),
      db.from("custom_offer_sale_payments").select("amount,paid_at").eq("status","paid"),
      db.from("custom_offer_sales").select("amount_kes,paid_at").eq("status","paid").in("payment_method",["cash","direct_till"]),
    ]);
    for(const result of [projectPayments,printPayments,offerPayments,walkInPayments,walkInCashSales]) if(result.error) throw result.error;
    return { projectPayments:(projectPayments.data??[]) as Payment[], printPayments:(printPayments.data??[]) as Payment[], offerPayments:(offerPayments.data??[]) as Payment[], walkInPayments:(walkInPayments.data??[]) as Payment[], walkInCashSales:(walkInCashSales.data??[]) as { amount_kes: number; paid_at: string | null }[] };
  },refetchInterval:60000});
  const supplierRows = suppliers.data ?? [];
  const expenseRows = expenses.data ?? [];
  const totalExpenses = expenseRows.reduce((sum,row)=>sum+Number(row.amount_kes),0);
  const totalRevenue = revenue.data ? [...revenue.data.projectPayments,...revenue.data.printPayments,...revenue.data.offerPayments,...revenue.data.walkInPayments].concat(revenue.data.walkInCashSales.map(row=>({amount:row.amount_kes}))).reduce((sum,row)=>sum+Number(row.amount),0) : 0;
  const printRevenue = (revenue.data?.printPayments ?? []).reduce((sum,row)=>sum+Number(row.amount),0);
  const printCosts = expenseRows.filter(row=>!!row.print_order_id).reduce((sum,row)=>sum+Number(row.amount_kes),0);
  const netTracked = totalRevenue-totalExpenses;
  const projectRows = projects.data ?? [];
  const projectPayments = revenue.data?.projectPayments ?? [];
  const serviceMargins = new Map<string,{revenue:number;cost:number;projects:Set<string>}>();
  for(const payment of projectPayments){
    const project=projectRows.find(item=>item.id===payment.project_id);
    if(!project) continue;
    const row=serviceMargins.get(project.service_slug)??{revenue:0,cost:0,projects:new Set<string>()};
    row.revenue+=Number(payment.amount);row.projects.add(project.id);serviceMargins.set(project.service_slug,row);
  }
  for(const cost of expenseRows){
    if(!cost.project_id) continue;
    const project=projectRows.find(item=>item.id===cost.project_id);
    if(!project) continue;
    const row=serviceMargins.get(project.service_slug)??{revenue:0,cost:0,projects:new Set<string>()};
    row.cost+=Number(cost.amount_kes);row.projects.add(project.id);serviceMargins.set(project.service_slug,row);
  }
  async function saveExpense(event: React.FormEvent){
    event.preventDefault();setError("");
    const amount=Number(expense.amount);
    if(!expense.description.trim()||!Number.isFinite(amount)||amount<=0){setError("Enter an expense description and a valid amount.");return;}
    const {data:user}=await supabase.auth.getUser();if(!user.user){setError("Sign in again.");return;}
    const {error}=await db.from("studio_expenses").insert({description:expense.description.trim(),category:expense.category,amount_kes:amount,incurred_on:expense.incurred_on,supplier_id:expense.supplier_id||null,project_id:expense.project_id||null,print_order_id:expense.print_order_id||null,notes:expense.notes.trim(),created_by:user.user.id});
    if(error){setError("Expense could not be saved.");return;}
    setExpense({description:"",category:"materials",amount:"",incurred_on:new Date().toISOString().slice(0,10),supplier_id:"",project_id:"",print_order_id:"",notes:""});setShowExpense(false);
    await Promise.all([qc.invalidateQueries({queryKey:["studio-expenses"]}),qc.invalidateQueries({queryKey:["studio-collected-revenue"]})]);
  }
  async function saveSupplier(event: React.FormEvent){
    event.preventDefault();setError("");
    if(supplier.name.trim().length<2){setError("Enter a supplier name.");return;}
    const {data:user}=await supabase.auth.getUser();if(!user.user){setError("Sign in again.");return;}
    const {error}=await db.from("studio_suppliers").insert({name:supplier.name.trim(),category:supplier.category,phone:supplier.phone.trim()||null,email:supplier.email.trim()||null,notes:supplier.notes.trim(),created_by:user.user.id});
    if(error){setError("Supplier could not be saved.");return;}
    setSupplier({name:"",category:"other",phone:"",email:"",notes:""});setShowSupplier(false);await qc.invalidateQueries({queryKey:["studio-suppliers"]});
  }
  async function deleteExpense(id:string){const {error}=await db.from("studio_expenses").delete().eq("id",id);if(error){setError("Expense could not be deleted.");return;}await qc.invalidateQueries({queryKey:["studio-expenses"]});}
  async function toggleSupplier(row:Supplier){const {error}=await db.from("studio_suppliers").update({is_active:!row.is_active}).eq("id",row.id);if(error){setError("Supplier status could not be changed.");return;}await qc.invalidateQueries({queryKey:["studio-suppliers"]});}
  return <section>
    <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">STUDIO OPERATIONS</p><h2 className="mt-1 font-display text-3xl">Finance & suppliers</h2><p className="mt-1 text-sm text-muted-foreground">Track collected payments, operating costs and the suppliers behind your work.</p></div>
    <nav className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Finance sections">{([{id:"overview",label:"Overview"},{id:"expenses",label:"Expenses"},{id:"suppliers",label:"Suppliers"}] as const).map(item=><button key={item.id} type="button" aria-pressed={tab===item.id} onClick={()=>setTab(item.id)} className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold ${tab===item.id?"border-foreground bg-foreground text-background":"border-line bg-card text-muted-foreground"}`}>{item.label}</button>)}</nav>
    {tab==="overview" && <><div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[{label:"Collected revenue",value:money(totalRevenue),icon:Banknote},{label:"Recorded expenses",value:money(totalExpenses),icon:ReceiptText},{label:"Net tracked cash",value:money(netTracked),icon:TrendingUp},{label:"Active suppliers",value:String(supplierRows.filter(row=>row.is_active).length),icon:Building2}].map(item=><div key={item.label} className="rounded-2xl border border-line bg-card p-4"><item.icon className="h-4 w-4 text-muted-foreground"/><p className="mt-3 font-display text-xl sm:text-2xl">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.label}</p></div>)}</div><p className="mt-3 text-xs text-muted-foreground">Net tracked cash is verified payment records minus expenses entered here. It is not a tax or accounting statement; unrecorded costs and non-integrated payments are excluded.</p>
      <div className="mt-6 rounded-2xl border border-line bg-card p-5"><h3 className="font-semibold">Print operations margin (tracked)</h3><p className="mt-1 text-xs text-muted-foreground">Revenue uses verified print payments. Costs include only expenses linked to a print order.</p><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">Revenue {money(printRevenue)} · Cost {money(printCosts)}</p></div><p className={`font-semibold ${printRevenue-printCosts<0?"text-destructive":"text-foreground"}`}>{money(printRevenue-printCosts)}</p></div></div><div className="mt-6 rounded-2xl border border-line bg-card p-5"><h3 className="font-semibold">Project service margin (tracked)</h3><p className="mt-1 text-xs text-muted-foreground">Revenue uses verified project payments. Costs include only expenses explicitly linked to a project.</p>{serviceMargins.size===0?<p className="mt-4 text-sm text-muted-foreground">Project payment and cost data will appear here.</p>:<div className="mt-4 space-y-3">{[...serviceMargins.entries()].map(([service,row])=><div key={service} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 last:border-0"><div><p className="text-sm font-semibold">{service.replace(/-/g," ")}</p><p className="text-xs text-muted-foreground">{row.projects.size} linked projects · revenue {money(row.revenue)} · cost {money(row.cost)}</p></div><p className={`font-semibold ${row.revenue-row.cost<0?"text-destructive":"text-foreground"}`}>{money(row.revenue-row.cost)}</p></div>)}</div>}</div></>}
    {tab==="expenses" && <><div className="mt-5 flex justify-end"><Button onClick={()=>setShowExpense(value=>!value)}><Plus className="mr-1 h-4 w-4"/>Record expense</Button></div>{showExpense&&<form onSubmit={saveExpense} className="mt-4 grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2"><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="expense-desc">Description</Label><Input id="expense-desc" value={expense.description} onChange={e=>setExpense({...expense,description:e.target.value})} maxLength={240} required/></div><div className="grid gap-1.5"><Label htmlFor="expense-amount">Amount (KES)</Label><Input id="expense-amount" type="number" min="1" step="0.01" value={expense.amount} onChange={e=>setExpense({...expense,amount:e.target.value})} required/></div><div className="grid gap-1.5"><Label htmlFor="expense-date">Date</Label><Input id="expense-date" type="date" value={expense.incurred_on} onChange={e=>setExpense({...expense,incurred_on:e.target.value})}/></div><div className="grid gap-1.5"><Label htmlFor="expense-category">Category</Label><select id="expense-category" value={expense.category} onChange={e=>setExpense({...expense,category:e.target.value})} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{["printing","materials","outsourcing","software","equipment","transport","marketing","other"].map(value=><option key={value}>{value}</option>)}</select></div><div className="grid gap-1.5"><Label htmlFor="expense-supplier">Supplier</Label><select id="expense-supplier" value={expense.supplier_id} onChange={e=>setExpense({...expense,supplier_id:e.target.value})} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="">No supplier selected</option>{supplierRows.filter(row=>row.is_active).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="expense-project">Related project (optional)</Label><select id="expense-project" value={expense.project_id} onChange={e=>setExpense({...expense,project_id:e.target.value})} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="">General studio cost</option>{(projects.data??[]).map(project=><option key={project.id} value={project.id}>{project.title}</option>)}</select></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="expense-print-order">Related print order (optional)</Label><select id="expense-print-order" value={expense.print_order_id} onChange={e=>setExpense({...expense,print_order_id:e.target.value})} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="">No linked print order</option>{(printOrders.data??[]).map(row=><option key={row.id} value={row.id}>{row.order_number}</option>)}</select></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="expense-notes">Notes</Label><Textarea id="expense-notes" value={expense.notes} onChange={e=>setExpense({...expense,notes:e.target.value})} maxLength={2000} rows={2}/></div><div className="flex gap-2 sm:col-span-2"><Button type="submit">Save expense</Button><Button type="button" variant="outline" onClick={()=>setShowExpense(false)}>Cancel</Button></div></form>}<div className="mt-4 overflow-hidden rounded-2xl border border-line bg-card"><div className="border-b border-line px-4 py-3 text-sm font-semibold">Expense ledger</div>{expenses.isLoading?<p className="p-5 text-sm text-muted-foreground">Loading expenses…</p>:expenseRows.length===0?<p className="p-8 text-center text-sm text-muted-foreground">No expenses recorded yet.</p>:<ul className="divide-y divide-line">{expenseRows.map(row=><li key={row.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{row.description}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{row.category} · {row.incurred_on} · {supplierRows.find(item=>item.id===row.supplier_id)?.name??"No supplier"}</p>{row.project_id&&<p className="mt-1 text-xs text-muted-foreground">Project: {projects.data?.find(item=>item.id===row.project_id)?.title??"Linked project"}</p>}</div><p className="font-semibold">{money(Number(row.amount_kes))}</p><Button type="button" variant="ghost" size="icon" aria-label={`Delete expense ${row.description}`} onClick={()=>void deleteExpense(row.id)}><Trash2 className="h-4 w-4"/></Button></li>)}</ul>}</div></>}
    {tab==="suppliers" && <><div className="mt-5 flex justify-end"><Button onClick={()=>setShowSupplier(value=>!value)}><Plus className="mr-1 h-4 w-4"/>Add supplier</Button></div>{showSupplier&&<form onSubmit={saveSupplier} className="mt-4 grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2"><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="supplier-name">Supplier / vendor name</Label><Input id="supplier-name" value={supplier.name} onChange={e=>setSupplier({...supplier,name:e.target.value})} maxLength={160} required/></div><div className="grid gap-1.5"><Label htmlFor="supplier-category">Category</Label><select id="supplier-category" value={supplier.category} onChange={e=>setSupplier({...supplier,category:e.target.value})} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{["printing","materials","outsourcing","software","equipment","transport","other"].map(value=><option key={value}>{value}</option>)}</select></div><div className="grid gap-1.5"><Label htmlFor="supplier-phone">Phone</Label><Input id="supplier-phone" value={supplier.phone} onChange={e=>setSupplier({...supplier,phone:e.target.value})} maxLength={30}/></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="supplier-email">Email</Label><Input id="supplier-email" type="email" value={supplier.email} onChange={e=>setSupplier({...supplier,email:e.target.value})} maxLength={254}/></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="supplier-notes">Notes</Label><Textarea id="supplier-notes" value={supplier.notes} onChange={e=>setSupplier({...supplier,notes:e.target.value})} maxLength={2000} rows={2}/></div><div className="flex gap-2 sm:col-span-2"><Button type="submit">Save supplier</Button><Button type="button" variant="outline" onClick={()=>setShowSupplier(false)}>Cancel</Button></div></form>}<div className="mt-4 space-y-2">{supplierRows.map(row=><article key={row.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-4"><Building2 className="h-5 w-5 text-muted-foreground"/><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{row.name}</p><p className="text-xs text-muted-foreground">{row.category} · {row.phone||row.email||"No contact saved"}</p></div><span className="text-xs text-muted-foreground">{row.is_active?"Active":"Inactive"}</span><Button type="button" variant="outline" size="sm" onClick={()=>void toggleSupplier(row)}>{row.is_active?"Deactivate":"Activate"}</Button></article>)}</div></>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
  </section>;
}
