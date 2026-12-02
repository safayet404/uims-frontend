// Opens a print-ready page (A4 landscape) of a section's or a teacher's routine
export const useRoutinePrint = () => {
  const toast = useToast()
  const { config } = useInstitution()
  const { t } = useLang()

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const cap = s => t(s.charAt(0).toUpperCase() + s.slice(1))

  const open = (title, subtitle, table) => {
    const win = window.open('', '_blank')
    if (!win) { toast.add({ title: t('Allow pop-ups to print'), color: 'warning' }); return }
    win.document.write(`<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4 landscape;margin:10mm}
      body{font-family:system-ui,'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#111;margin:0}
      h1{font-size:18px;margin:0}.sub{color:#555;font-size:12px;margin:2px 0 10px}
      table{width:100%;border-collapse:collapse;table-layout:fixed}
      th,td{border:1px solid #999;padding:4px 5px;font-size:11px;vertical-align:top}
      th{background:#f1f5f9}.time{font-weight:normal;color:#555;font-size:10px}
      .brk{background:#fef3c7;text-align:center;vertical-align:middle;width:22px}
      .brk span{writing-mode:vertical-rl;transform:rotate(180deg)}
      .s{font-weight:600}.t{color:#444}.r{color:#777;font-size:10px}.day{width:70px;text-align:left}
    </style></head><body><h1>${esc(config.value.name || '')} — ${esc(title)}</h1><p class="sub">${esc(subtitle)}</p>${table}</body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  const printGroup = (routine) => {
    const at = new Map(routine.slots.map(s => [`${s.day}-${s.class_period_id}`, s]))
    const head = routine.periods.map(p => p.is_break
      ? '<th class="brk"></th>'
      : `<th>${esc(t(p.name))}<br><span class="time">${p.start_time}–${p.end_time}</span></th>`).join('')
    const body = routine.days.map((day, d) => `<tr><th class="day">${cap(day)}</th>${routine.periods.map((p) => {
      if (p.is_break) return d === 0 ? `<td class="brk" rowspan="${routine.days.length}"><span>${esc(t(p.name))} ${p.start_time}–${p.end_time}</span></td>` : ''
      const s = at.get(`${day}-${p.id}`)
      return `<td>${s ? `<div class="s">${esc(s.subject?.name || '')}</div><div class="t">${esc(s.teacher?.name || '')}</div>${s.room ? `<div class="r">${esc(t('Room {room}', { room: s.room }))}</div>` : ''}` : ''}</td>`
    }).join('')}</tr>`).join('')
    open(t('Class routine: {name}', { name: routine.group.display_name }), t('Academic year {year}', { year: routine.group.academic_year }), `<table><thead><tr><th class="day">${esc(t('Day'))}</th>${head}</tr></thead><tbody>${body}</tbody></table>`)
  }

  const printTeacher = (name, routine) => {
    const rows = routine.days.map((day) => {
      const slots = routine.slots.filter(s => s.day === day)
      return `<tr><th class="day">${cap(day)}</th><td>${slots.map(s => `<div><span class="s">${s.period.start_time}–${s.period.end_time}</span> ${esc(s.group.display_name)} · ${esc(s.subject || '')}${s.room ? ` · ${esc(t('Room {room}', { room: s.room }))}` : ''}</div>`).join('') || `<span class="r">${esc(t('No class'))}</span>`}</td></tr>`
    }).join('')
    open(t('Teacher routine: {name}', { name }), t('Academic year {year}', { year: routine.academic_year }), `<table><tbody>${rows}</tbody></table>`)
  }

  return { printGroup, printTeacher }
}
