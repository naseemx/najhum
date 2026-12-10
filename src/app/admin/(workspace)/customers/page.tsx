"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Users,
  Search,
  Download,
  Trash2,
  FileText,
  Mail,
  ExternalLink,
  Calendar,
  MessageCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  companyName?: string | null;
  country?: string | null;
  industry?: string | null;
  goals?: string | null;
  productName?: string | null;
  brochureUrl?: string | null;
  source: string;
  verified: boolean;
  createdAt: string;
}

function csvCell(value: string | null | undefined) {
  const text = value ?? "";
  const safeText = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterSource, setFilterSource] = useState<"all" | "brochure_download" | "contact_form">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/customers");
      if (!res.ok) throw new Error("Failed to load customer leads");
      const data = await res.json();
      setCustomers(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching customers";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // State updates occur after network I/O, not synchronously in the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCustomers();
  }, [fetchCustomers]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete lead "${name}"?`)) return;
    try {
      setDeletingId(id);
      const res = await fetch(`/api/admin/customers/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete lead");
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      toast.success("Lead removed successfully");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error deleting lead";
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.toLowerCase().includes(search.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(search.toLowerCase())) ||
        (c.productName && c.productName.toLowerCase().includes(search.toLowerCase()));

      const matchesSource =
        filterSource === "all" ? true : c.source === filterSource;

      return matchesSearch && matchesSource;
    });
  }, [customers, search, filterSource]);

  const stats = useMemo(() => {
    const total = customers.length;
    const brochures = customers.filter((c) => c.source === "brochure_download").length;
    const contact = customers.filter((c) => c.source === "contact_form").length;
    return { total, brochures, contact };
  }, [customers]);

  const exportToCSV = () => {
    if (filteredCustomers.length === 0) {
      toast.error("No customer records to export");
      return;
    }

    const headers = [
      "Name", "Phone", "Email", "Source", "Product / Solution", "Brochure URL", "Date",
      "Company", "Country", "Industry", "Project Goals",
    ];
    const rows = filteredCustomers.map((c) => [
      c.name,
      c.phone,
      c.email,
      c.source === "brochure_download" ? "Brochure Download" : "Contact Enquiry",
      c.productName,
      c.brochureUrl,
      new Date(c.createdAt).toLocaleString(),
      c.companyName,
      c.country,
      c.industry,
      c.goals,
    ]);

    const csvContent = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csvContent], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `najhum-leads-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Exported leads to CSV");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="text-primary h-7 w-7" />
            Customers & Leads
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Verified leads who submitted their phone number for brochure downloads or contacted you.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchCustomers}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-primary" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Download size={14} />
            Export to CSV
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Leads</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <Users size={22} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Brochure Downloads</p>
            <p className="text-3xl font-extrabold text-emerald-600 mt-1">{stats.brochures}</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <FileText size={22} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Contact Enquiries</p>
            <p className="text-3xl font-extrabold text-blue-600 mt-1">{stats.contact}</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Mail size={22} />
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or product..."
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilterSource("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterSource === "all"
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterSource("brochure_download")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterSource === "brochure_download"
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Brochures ({stats.brochures})
          </button>
          <button
            type="button"
            onClick={() => setFilterSource("contact_form")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterSource === "contact_form"
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Contact Enquiries ({stats.contact})
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 size={32} className="animate-spin text-primary" />
            <p className="text-sm">Loading customer leads...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
              <Users size={28} />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No leads found</h3>
            <p className="text-sm text-slate-500 max-w-sm mt-1">
              {search
                ? "No customer matches your search filter."
                : "When visitors verify via WhatsApp to download brochures or submit contact forms, they will show up here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider font-semibold text-slate-400 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Phone Number</th>
                  <th className="py-3.5 px-6">Source / Event</th>
                  <th className="py-3.5 px-6">Product / Solution</th>
                  <th className="py-3.5 px-6">Date & Time</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredCustomers.map((lead) => {
                  const rawPhone = lead.phone.replace(/[^0-9]/g, "");
                  const whatsappLink = `https://wa.me/${rawPhone}`;
                  const isContactEnquiry = lead.source === "contact_form";
                  const enquiryFields = [
                    ["Company", lead.companyName],
                    ["Country", lead.country],
                    ["Industry", lead.industry],
                    ["Project goals", lead.goals],
                  ];

                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Name & Avatar */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-primary/20 to-blue-400/20 text-primary font-bold text-xs flex items-center justify-center uppercase shrink-0">
                            {lead.name.slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{lead.name}</p>
                            {lead.email && (
                              <p className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
                                <Mail size={11} /> {lead.email}
                              </p>
                            )}
                          </div>
                        </div>
                        {isContactEnquiry && (
                          <details className="mt-2 max-w-sm text-xs">
                            <summary className="w-fit cursor-pointer rounded font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2">
                              Enquiry details
                            </summary>
                            <dl className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                              {enquiryFields.map(([label, value]) => (
                                <div key={label}>
                                  <dt className="font-semibold text-slate-700">{label}</dt>
                                  <dd className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
                                    {value || "Not provided"}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </details>
                        )}
                      </td>

                      {/* Phone Number */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-800 text-xs font-semibold bg-slate-100 px-2.5 py-1 rounded-md">
                            {lead.phone}
                          </span>
                          {rawPhone && (
                            <a
                              href={whatsappLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Chat on WhatsApp"
                              className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Source */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {lead.source === "brochure_download" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <FileText size={12} /> Brochure Download
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
                            <Mail size={12} /> Contact Enquiry
                          </span>
                        )}
                      </td>

                      {/* Product */}
                      <td className="py-4 px-6">
                        {lead.productName ? (
                          <div className="flex items-center gap-1.5">
                            <span className="max-w-[180px] text-xs font-semibold text-slate-800 [overflow-wrap:anywhere]">
                              {lead.productName}
                            </span>
                            {lead.brochureUrl && (
                              <a
                                href={lead.brochureUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="View Downloaded Brochure"
                                className="text-primary hover:text-primary/80"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">General</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-6 whitespace-nowrap text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} className="text-slate-400" />
                          {new Date(lead.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-400">
                            {new Date(lead.createdAt).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDelete(lead.id, lead.name)}
                          disabled={deletingId === lead.id}
                          title="Delete Lead"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === lead.id ? (
                            <Loader2 size={15} className="animate-spin text-red-600" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
