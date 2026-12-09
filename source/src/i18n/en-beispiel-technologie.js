/* Vizfoo · Englisch: Beispielprojekt Technologie (src/examples/technologie.js). Labor Feldwerk und Modellreihe Tessaro heißen in allen Modulen gleich. */
'use strict';
GS.I18N.add('en', {
  'Beispielprojekt Technologie': 'Technology sample project',
  'Ein KI-Labor bringt seine Modellreihe in den Einsatz: Skalierung, Effizienz, Modellgüte, Verbreitung und Betrieb': 'An AI lab takes its model line into service: scaling, efficiency, model quality, adoption and operations'
});
GS.I18N.module('en', {
  skalierung: {
    'Jede Verzehnfachung des Rechenaufwands senkt den Fehler um 12 %, das Ziel braucht das 4,5-Fache': 'Each tenfold increase in compute cuts the error by 12%; the target needs 4.5 times as much',
    'Testfehler der Trainingsläufe für die Modellreihe Tessaro nach Rechenaufwand, beide Achsen logarithmisch': 'Test loss of the training runs for the Tessaro model line by compute, both axes logarithmic',
    'Feldwerk Forschung, Trainingsprotokolle, Beispieldaten': 'Feldwerk Research, training logs, sample data',
    'Rechenaufwand in Petaflop-Tagen': 'Compute in petaflop-days', 'Testfehler (Verlust)': 'Test error (loss)', 'Ziel Tessaro 3': 'Target for Tessaro 3',
    'Lauf': 'Run', 'Tessaro 1': 'Tessaro 1', 'Tessaro 2': 'Tessaro 2', 'Petaflop-Tage': 'Petaflop-days', 'Testfehler': 'Test error',
    'Testlauf 1': 'Test run 1', 'Testlauf 2': 'Test run 2', 'Testlauf 3': 'Test run 3', 'Testlauf 4': 'Test run 4', 'Testlauf 5': 'Test run 5', 'Testlauf 6': 'Test run 6', 'Testlauf 7': 'Test run 7', 'Testlauf 8': 'Test run 8',
    'Beide Achsen sind logarithmisch: Jeder Gitterschritt steht für das Zehnfache.': 'Both axes are logarithmic: each grid step stands for a factor of ten.',
    'Zehn Trainingsläufe von 0,1 bis 3.000 Petaflop-Tagen, vom ersten Testlauf bis Tessaro 2.': 'Ten training runs from 0.1 to 3,000 petaflop-days, from the first test run to Tessaro 2.',
    'Die Punkte liegen fast genau auf einer Geraden: Je Verzehnfachung sinkt der Fehler um 12 %.': 'The points lie almost exactly on a straight line: each tenfold increase cuts the error by 12%.',
    'Fortgeschrieben auf 15.000 Petaflop-Tage erwartet das Gesetz einen Fehler von 1,69.': 'Extended to 15,000 petaflop-days, the law expects an error of 1.69.',
    'Das Ziel von 1,7 ist bei rund 14.000 Petaflop-Tagen erreicht, dem 4,5-Fachen von Tessaro 2.': 'The target of 1.7 is reached at around 14,000 petaflop-days, 4.5 times as much as Tessaro 2.'
  },
  leistungskurve: {
    'Tessaro 3 schafft den Spitzendurchsatz des Vorgängers mit 59 % weniger Strom': 'Tessaro 3 matches its predecessor’s peak throughput with 59% less power',
    'Erzeugte Tokens je Sekunde in Tausend nach Leistungsaufnahme des Servers in Kilowatt': 'Tokens generated per second in thousands by server power draw in kilowatts',
    'Feldwerk Lastmessung im eigenen Rechenzentrum, Beispieldaten': 'Feldwerk load test in its own data center, sample data',
    'Leistungsaufnahme des Servers in Kilowatt': 'Server power draw in kilowatts', 'Tokens je Sekunde in Tausend': 'Tokens per second in thousands',
    'Generation': 'Generation', 'Tessaro 1': 'Tessaro 1', 'Tessaro 2': 'Tessaro 2', 'Tessaro 3': 'Tessaro 3', 'Bisher: Tessaro 2': 'Previous: Tessaro 2', 'Neu: Tessaro 3': 'New: Tessaro 3', 'Leistungsaufnahme in kW': 'Power draw in kW', 'Tokens je Sekunde in Tsd.': 'Tokens per second in k',
    'Je mehr Strom der Server aufnimmt, desto mehr Tokens erzeugt er, aber mit abnehmendem Zuwachs.': 'The more power the server draws, the more tokens it generates, but with diminishing gains.',
    'Tessaro 2 erreicht bei 12 Kilowatt seine Spitze von 9.600 Tokens je Sekunde.': 'Tessaro 2 reaches its peak of 9,600 tokens per second at 12 kilowatts.',
    'Tessaro 3 liegt bei jeder Leistungsaufnahme deutlich darüber.': 'Tessaro 3 is clearly higher at every power draw.',
    'Für den Spitzendurchsatz des Vorgängers braucht Tessaro 3 nur 5 statt 12 Kilowatt: 59 % weniger.': 'For its predecessor’s peak throughput, Tessaro 3 needs only 5 instead of 12 kilowatts: 59% less.',
    'Bei gleichen 12 Kilowatt erzeugt Tessaro 3 15.000 statt 9.600 Tokens je Sekunde, 56 % mehr.': 'At the same 12 kilowatts, Tessaro 3 generates 15,000 instead of 9,600 tokens per second, 56% more.'
  },
  roc: {
    'Der Faktenprüfer trennt gut: Beim besten Ausgleich fängt er 84 % der falschen Antworten ab': 'The fact checker separates well: at the best balance, it catches 84% of wrong answers',
    'Antworten von Tessaro 3 im Prüfdatensatz nach Score des Faktenprüfers und Urteil der Fachprüfer': 'Tessaro 3 answers in the test set by fact checker score and expert reviewers’ verdict',
    'Feldwerk Evaluierung, 2.914 begutachtete Antworten, Beispieldaten': 'Feldwerk evaluation, 2,914 reviewed answers, sample data',
    'fehlerhaft': 'wrong', 'korrekt': 'correct', 'Fehlerhaft (1 = ja, 0 = nein)': 'Wrong (1 = yes, 0 = no)', 'Antworten': 'Answers',
    'Jede Schwelle des Faktenprüfers ergibt einen Punkt: erkannte falsche Antworten gegen Fehlalarme.': 'Each threshold of the fact checker gives one point: wrong answers caught versus false alarms.',
    'Die Kurve liegt weit über der Diagonale, die Fläche darunter beträgt 0,91.': 'The curve lies far above the diagonal; the area below it is 0.91.',
    'Streng eingestellt schlägt der Prüfer selten falsch an, übersieht aber jede zweite falsche Antwort.': 'Set strictly, the checker rarely raises a false alarm but misses every second wrong answer.',
    'Locker eingestellt fängt er 98 % ab, hält aber mehr als die Hälfte der korrekten Antworten auf.': 'Set leniently, it catches 98% but holds up more than half of the correct answers.',
    'Schwelle 0,65: streng': 'Threshold 0.65: strict', 'Schwelle 0,35: locker': 'Threshold 0.35: lenient', 'Schwelle 0,50: bester Ausgleich': 'Threshold 0.50: best balance',
    'Bei 0,50 erkennt er 84 % der falschen Antworten bei 18 % Fehlalarmen.': 'At 0.50, it catches 84% of wrong answers with 18% false alarms.'
  },
  abtest: {
    'Mit Quellenangaben übernehmen Nutzende die Antwort öfter, Variante B gewinnt fast sicher': 'With sources cited, users adopt the answer more often, and variant B almost certainly wins',
    'Tessaro Assist im September 2026: Anteil der Antworten, die Nutzende übernehmen, je Variante': 'Tessaro Assist in September 2026: share of answers that users adopt, by variant',
    'Produktanalyse Tessaro Assist, Beispieldaten': 'Tessaro Assist product analytics, sample data',
    'Übernahme': 'Adoption', 'Übernahmequote': 'Adoption rate', 'Variante': 'Variant', 'Antworten': 'Answers', 'Übernommen': 'Adopted',
    'A (bisher)': 'A (current)', 'B (Quellen)': 'B (sources)', 'C (Rückfrage)': 'C (follow-up)',
    'Drei Varianten von Tessaro Assist, gemessen an der Quote übernommener Antworten.': 'Three variants of Tessaro Assist, measured by the rate of adopted answers.',
    'Wenige Antworten': 'Few answers', 'Nach den ersten Tagen überlappen die Kurven noch stark, ein Urteil wäre verfrüht.': 'After the first days, the curves still overlap heavily, so a verdict would be premature.',
    'Alle Antworten': 'All answers', 'Mit gut 18.000 Antworten je Variante werden die Kurven schmal.': 'With just over 18,000 answers per variant, the curves become narrow.',
    'B mit Quellen liegt bei 42,7 %, A ohne Quellen bei 40,0 %, kaum Überlappung.': 'B with sources is at 42.7%, A without sources at 40.0%, with hardly any overlap.',
    'B schlägt A mit über 99,9 % Wahrscheinlichkeit, der erwartete Zuwachs beträgt 6,8 %.': 'B beats A with a probability of over 99.9%; the expected lift is 6.8%.'
  },
  skurve: {
    'Tessaro Assist hat den Wendepunkt hinter sich, die Nutzung sättigt bei rund drei Vierteln': 'Tessaro Assist is past its inflection point, and usage is leveling off at around three quarters',
    'Anteil der Lizenzplätze, die Tessaro Assist mindestens einmal pro Woche nutzen, in %': 'Share of licensed seats that use Tessaro Assist at least once a week, in %',
    'Nutzungsstatistik Geschäftskunden, Beispieldaten': 'Business customer usage statistics, sample data',
    'Monate seit Marktstart': 'Months since launch', 'Monat': 'Month', 'Aktive Plätze in %': 'Active seats in %',
    'Gezeigt ist, welcher Anteil der Lizenzplätze Tessaro Assist jede Woche nutzt.': 'The chart shows the share of licensed seats that use Tessaro Assist every week.',
    'In 20 Monaten steigt die Nutzung von 1,5 auf 71 % der Plätze.': 'In 20 months, usage rises from 1.5 to 71% of seats.',
    'Im Monat 12 war das Wachstum am stärksten, seitdem flacht es ab.': 'Growth was strongest in month 12 and has been flattening since.',
    'Die Kurve sättigt bei 74 %, heute sind 96 % davon erreicht.': 'The curve levels off at 74%; 96% of that has been reached today.',
    'Phasen der Übernahme': 'Adoption phases', 'Die frühe Mehrheit ist an Bord, jetzt folgen späte Mehrheit und Nachzügler.': 'The early majority is on board; the late majority and laggards follow now.'
  },
  kano: {
    'Datenschutz und Quellen sind Pflicht, der Agent für Routineaufgaben begeistert am meisten': 'Privacy and sources are a must, while the agent for routine tasks delights the most',
    'Merkmale von Tessaro Assist nach Kano-Befragung, Antworten von 320 Nutzerinnen und Nutzern': 'Features of Tessaro Assist from a Kano survey, responses from 320 users',
    'Kundenbefragung Tessaro Assist, Beispieldaten': 'Tessaro Assist customer survey, sample data',
    'Keine Speicherung der Daten': 'No data retention', 'Quellen zu jeder Antwort': 'Sources for every answer', 'Antwort in unter 2 Sekunden': 'Answer in under 2 seconds', 'Eigene Dokumente einbinden': 'Connect own documents',
    'Agent für Routineaufgaben': 'Agent for routine tasks', 'Protokolle zusammenfassen': 'Summarize minutes', 'Sprachsteuerung': 'Voice control', 'Avatar mit Gesicht': 'Avatar with a face',
    '320 Nutzerinnen und Nutzer haben acht Merkmale von Tessaro Assist bewertet.': '320 users rated eight features of Tessaro Assist.',
    'Basismerkmale werden erwartet, Leistung zahlt sich linear aus, Begeisterung überrascht.': 'Basic features are expected, performance pays off linearly, and delighters surprise.',
    'Jedes Merkmal wandert dorthin, wo die meisten Antworten es einordnen.': 'Each feature moves to where most responses place it.',
    'Rechts unten steht, was beim Fehlen schadet, oben, was bei Erfüllung begeistert.': 'Bottom right shows what hurts when missing; the top shows what delights when present.',
    'Ohne Speicherverzicht sinkt die Zufriedenheit am stärksten, der Agent begeistert am meisten.': 'Without the no-retention promise, satisfaction drops the most; the agent delights the most.',
    'Sprachsteuerung und Avatar sind den meisten gleichgültig.': 'Most users are indifferent to voice control and the avatar.'
  },
  szene: {
    'Eine Anfrage, sechs Stationen: Jede Antwort wird geprüft, bevor sie das Rechenzentrum verlässt': 'One request, six stations: every answer is checked before it leaves the data center',
    'Freie Szene: So beantwortet Tessaro Assist eine Frage': 'Free scene: how Tessaro Assist answers a question', 'Feldwerk Produktarchitektur, vereinfacht': 'Feldwerk product architecture, simplified',
    'Rechenzentrum Feldwerk in der EU': 'Feldwerk data center in the EU', 'Frage kommt an': 'Question arrives', 'Wie lange gilt die Kündigungsfrist?': 'How long is the notice period?',
    'Schutzfilter': 'Safety filter', 'prüft auf Missbrauch und Geheimnisse': 'checks for misuse and secrets', 'Wissensabruf': 'Knowledge retrieval', '3 passende Stellen aus 12.000 Dokumenten': '3 matching passages from 12,000 documents',
    'Tessaro 3 antwortet': 'Tessaro 3 answers', 'formuliert mit Quellenangaben': 'writes with cited sources', 'Faktenprüfer': 'Fact checker', 'vergleicht Antwort und Quellen': 'compares answer and sources',
    'Antwort mit Quellen': 'Answer with sources', 'nach 1,4 Sekunden beim Nutzer': 'with the user after 1.4 seconds', 'Anfragen je Tag in Mio.: ': 'Requests per day in millions: ', 'Ohne Beanstandung in %: ': 'Without objection in %: ',
    'Frage': 'Question', 'Schutz': 'Safety', 'Abruf': 'Retrieval', 'Antwort': 'Answer', 'Prüfung': 'Check', 'Ausgabe': 'Output', 'Betrieb': 'Operations',
    'Eine Nutzerin fragt nach der Kündigungsfrist in ihrem Vertrag.': 'A user asks about the notice period in her contract.',
    'Im Rechenzentrum prüft zuerst ein Schutzfilter auf Missbrauch und Geheimnisse.': 'In the data center, a safety filter first checks for misuse and secrets.',
    'Der Wissensabruf findet drei passende Stellen in 12.000 Dokumenten.': 'Knowledge retrieval finds three matching passages in 12,000 documents.',
    'Tessaro 3 formuliert die Antwort und nennt die Quellen.': 'Tessaro 3 writes the answer and cites the sources.',
    'Der Faktenprüfer vergleicht die Antwort mit den Quellen.': 'The fact checker compares the answer with the sources.',
    'Nach 1,4 Sekunden erhält die Nutzerin die geprüfte Antwort.': 'After 1.4 seconds, the user receives the checked answer.',
    'Täglich laufen 2,1 Millionen Anfragen so durch, 97,6 % ohne Beanstandung.': 'Every day, 2.1 million requests take this path, 97.6% without objection.',
    'Keine Antwort verlässt das Rechenzentrum ungeprüft.': 'No answer leaves the data center unchecked.'
  },
  kontrollkarte: {
    'Seit dem Update am 21. November antwortet Tessaro Assist systematisch langsamer': 'Since the update on November 21, Tessaro Assist has been answering systematically slower',
    'Mittlere Antwortzeit je Tag im November 2026 in Millisekunden, Grenzen aus den ersten zwei Wochen': 'Average response time per day in November 2026 in milliseconds, limits from the first two weeks',
    'Betriebsüberwachung Tessaro Assist, Beispieldaten': 'Tessaro Assist operations monitoring, sample data',
    'Tag': 'Day', 'Antwortzeit in ms': 'Response time in ms',
    'Die mittlere Antwortzeit schwankt Anfang November um 1.400 Millisekunden.': 'In early November, the average response time fluctuates around 1,400 milliseconds.',
    'Aus den ersten zwei Wochen ergeben sich Mittel 1.405 und obere Grenze 1.485 Millisekunden.': 'The first two weeks give a mean of 1,405 and an upper limit of 1,485 milliseconds.',
    'Seit dem Update am 21. November liegen alle zehn Tage über der Grenze, im Mittel bei 1.515.': 'Since the update on November 21, all ten days lie above the limit, at 1,515 on average.',
    'Der Ausreißer am 10. November ist ein Einzelfall, der Anstieg danach ist systematisch.': 'The outlier on November 10 is a one-off; the rise afterward is systematic.'
  },
  prozessvarianten: {
    'Gut die Hälfte der Modellupdates geht glatt durch, ein Nachtraining kostet fast eine Woche': 'Just over half of the model updates go through smoothly, while retraining costs almost a week',
    'Direkte Abfolgen bei der Freigabe von 40 Modellupdates 2026, Zahl der Updates und mittlere Dauer je Übergang': 'Direct sequences in the release of 40 model updates in 2026, number of updates and average duration per transition',
    'Ereignisprotokoll der Freigabestrecke, Beispieldaten': 'Release pipeline event log, sample data',
    'Update': 'Update', 'Aktivität': 'Activity', 'Zeitstempel': 'Timestamp',
    'Training': 'Training', 'Tests': 'Tests', 'Sicherheit': 'Safety', 'Entscheid': 'Decision', 'Rollout': 'Rollout', 'Nachtraining': 'Retraining', 'Angriffstest': 'Red team', 'Verworfen': 'Discarded',
    'Das Ereignisprotokoll zeigt, wie 40 Modellupdates 2026 von Training bis Rollout liefen.': 'The event log shows how 40 model updates went from training to rollout in 2026.',
    'Der Hauptpfad führt über Tests, Sicherheit und Entscheid zum Rollout.': 'The main path runs through tests, safety and decision to rollout.',
    '22 von 40 Updates laufen ohne Abweichung durch, das sind 55 %.': '22 of 40 updates go through without deviation, which is 55%.',
    'Neun Updates brauchen ein Nachtraining, sieben einen zusätzlichen Angriffstest.': 'Nine updates need retraining, seven an additional red-team test.',
    'Fünf Varianten, drei Updates werden nach dem Entscheid verworfen.': 'Five variants; three updates are discarded after the decision.',
    'Nach einem Nachtraining dauert es im Mittel 6,6 Tage, bis die Tests wieder beginnen.': 'After retraining, it takes 6.6 days on average until testing starts again.'
  },
  lagebild: {
    'Lagebild Betrieb: Das Update bremst, Nachtrainings verzögern': 'Operations: the update slows answers, retraining slows releases',
    'Zwei Blickwinkel auf den Betrieb von Tessaro Assist im Jahr 2026': 'Two perspectives on running Tessaro Assist in 2026',
    'Betriebsüberwachung, Ereignisprotokoll der Freigabestrecke; Beispieldaten': 'Operations monitoring, release pipeline event log; sample data',
    'Antwortzeit je Tag in Millisekunden, November': 'Response time per day in milliseconds, November', 'Freigabe von 40 Modellupdates': 'Release of 40 model updates',
    'Das Lagebild verbindet zwei Blickwinkel auf den Betrieb.': 'The situation report combines two perspectives on operations.',
    'Antwortzeit': 'Response time', 'Seit dem Update am 21. November antwortet Tessaro Assist rund 110 Millisekunden langsamer.': 'Since the update on November 21, Tessaro Assist has been answering around 110 milliseconds slower.',
    'Freigaben': 'Releases', 'Nachtrainings sind der größte Zeitfresser bei den Freigaben.': 'Retraining is the biggest time sink in releases.'
  }
});
