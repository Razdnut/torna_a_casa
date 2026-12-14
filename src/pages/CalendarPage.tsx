import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDayKey, formatReadableDate, parseDayKey } from "@/lib/worklog-date";
import { formatDuration } from "@/lib/worklog-progress";
import { calculateMonthBalance, formatSignedDuration, type MonthlyBalanceAdjustments } from "@/lib/month-balance";
import { buildMonthReport } from "@/lib/month-report";
import { getOvertimeGoals, getMonthlyBalanceAdjustments, listLeaveEntries, listWorkDays, loadWorkDay } from "@/lib/worklog-storage";
import type { LeaveEntry } from "@/types/leave";
import { WorkDayEntry, WorkDayRecord } from "@/types/worklog";

const CalendarPage = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [adjustments, setAdjustments] = useState<MonthlyBalanceAdjustments>({});
  const [goals, setGoals] = useState<Record<string, number>>({});
  const [leaves, setLeaves] = useState<LeaveEntry[]>([]);
  const [error, setError] = useState("");
  const [savedDays, setSavedDays] = useState<WorkDayEntry[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<WorkDayRecord | null>(null);
  const selectedDayKey = formatDayKey(selectedDate);

  const refreshSavedDays = useCallback(async () => {
    try {
      const [days, adjustments, leaves, goals] = await Promise.all([listWorkDays(), getMonthlyBalanceAdjustments(), listLeaveEntries(), getOvertimeGoals()]);
      setGoals(goals);
      setSavedDays(days); setAdjustments(adjustments); setLeaves(leaves); setError("");
    } catch { setError("Impossibile caricare il saldo. Riprova."); }
  }, []);
  useEffect(() => { refreshSavedDays(); }, [refreshSavedDays]);
  useEffect(() => { loadWorkDay(selectedDayKey).then((record) => setSelectedRecord(record)); }, [selectedDayKey]);

  const savedDates = useMemo(() => savedDays.map((day) => parseDayKey(day.dayKey)), [savedDays]);
  const selectedMonth = selectedDayKey.slice(0, 7);
  const monthEntries = savedDays.filter((day) => day.dayKey.startsWith(selectedMonth));
  const balance = calculateMonthBalance(selectedMonth, savedDays, leaves, adjustments, goals);
  const totals = buildMonthReport(selectedMonth, monthEntries, leaves, goals).rows.find(row => row.dayKey === selectedDayKey)?.totals;
  const monthTotals = { credit: Math.max(0, balance.closing), debt: Math.max(0, -balance.closing) };

  return (
    <main className="min-h-screen bg-background p-4">
      <div className="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Calendario giornate</CardTitle><CardDescription>Seleziona un giorno per recuperare i dati salvati.</CardDescription></CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Calendar mode="single" selected={selectedDate} onSelect={(date) => { if (date) setSelectedDate(date); }} modifiers={{ saved: savedDates }} modifiersClassNames={{ saved: "bg-primary/20 rounded-md" }} className="rounded-md border" />
            <Button variant="outline" onClick={refreshSavedDays}>Aggiorna giorni salvati</Button>
            {error && <p role="alert" className="text-destructive">{error}</p>}
            <div className="grid w-full grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-md bg-muted p-2"><strong className="block text-base">{monthEntries.length}</strong>giorni</div>
              <div className="rounded-md bg-emerald-50 p-2 text-emerald-800"><strong className="block text-base">{formatDuration(monthTotals.credit)}</strong>credito</div>
              <div className="rounded-md bg-rose-50 p-2 text-rose-800"><strong className="block text-base">{formatDuration(monthTotals.debt)}</strong>debito</div>
            </div>
            <p className="text-sm text-muted-foreground">Saldo disponibile con riporto: {formatSignedDuration(balance.closing)}. Il riporto si azzera a gennaio.</p>
            <Button asChild variant="outline"><Link to="/archivio">Gestisci saldo nell’archivio</Link></Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{formatReadableDate(selectedDayKey)}</CardTitle><CardDescription>{selectedRecord ? "Dati trovati per questa giornata." : "Nessun dato salvato per questa data."}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {selectedRecord ? (
              <>
                <p><strong>Ingresso:</strong> {selectedRecord.morningIn || "-"}</p>
                <p><strong>Pausa:</strong> {selectedRecord.skipLunch ? "Nessuna" : selectedRecord.pauseNoExit ? "Senza uscita" : `${selectedRecord.lunchOut || "-"} → ${selectedRecord.lunchIn || "-"}`}</p>
                <p><strong>Uscita finale:</strong> {selectedRecord.finalOut || "-"}</p>
                <p><strong>Permessi:</strong> {selectedRecord.usedPermit ? "Sì" : "No"}</p>
                {totals && <div className="rounded-md bg-muted p-3 text-sm">
                  <strong>Esito:</strong> {[
                    totals.overtime && `Straordinario ${formatDuration(totals.overtime)}`,
                    totals.credit && `Credito ${formatDuration(totals.credit)}`,
                    totals.debt && `Debito ${formatDuration(totals.debt)}`,
                  ].filter(Boolean).join(" · ") || "Giornata regolare"}
                </div>}
                <p><strong>Ultimo salvataggio:</strong> {new Date(selectedRecord.updatedAt).toLocaleString("it-IT")}</p>
              </>
            ) : <p className="text-sm text-muted-foreground">Apri il tracker e salva la giornata per vederla qui.</p>}
            <Button asChild className="w-full"><Link to={`/tracker/${selectedDayKey}`}>Apri nel tracker</Link></Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default CalendarPage;
