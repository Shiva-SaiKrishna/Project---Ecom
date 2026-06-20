"use client";

import { useState } from "react";
import { Download, Calendar } from "lucide-react";

export default function DayWiseReport() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const res = await fetch(`/api/reports/daily?date=${selectedDate}`);
      
      if (!res.ok) {
        throw new Error("Failed to generate report");
      }
      
      // Convert response to blob for download
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `Srinivasa-Computers-Report-${selectedDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      alert(error.message || "Something went wrong.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="bg-white p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center shrink-0">
          <Calendar className="w-6 h-6 text-[#0050d1]" />
        </div>
        <div>
          <h2 className="text-lg font-black uppercase tracking-widest text-[#1a1a1a]">
            Day-Wise Accounting
          </h2>
          <p className="text-xs text-gray-500 font-medium">
            Export a daily report of all sales and items bought.
          </p>
        </div>
      </div>
      
      <div className="flex items-center gap-4 w-full md:w-auto">
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="border border-gray-200 p-3 rounded-sm text-sm outline-none focus:border-[#0050d1] text-gray-600 font-bold"
        />
        <button
          onClick={handleDownload}
          disabled={isDownloading || !selectedDate}
          className="bg-[#0050d1] hover:bg-[#003d9e] text-white px-6 py-3 font-black text-xs uppercase tracking-widest transition-all rounded-sm flex items-center gap-2 disabled:opacity-50"
        >
          {isDownloading ? "Processing..." : (
            <>
              <Download className="w-4 h-4" /> Download Excel
            </>
          )}
        </button>
      </div>
    </div>
  );
}
