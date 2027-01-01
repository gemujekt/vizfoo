# Part B of the user manual 2.1: chapters inhalt, direkt, daten, animation, element, grafik
# expects: kap(), bild(), zwei(); the generator replaces placeholders such as §NAME§, §SYMBOLE§.

# ---------------------------------------------------------------- Content
kap('inhalt', 'You maintain the text and structure of a graphic in the “Content” tab', zwei(
bild('10-inhalt', 'Content tab for the network diagram', breite=404, cap='The “Content” tab for the network diagram', klasse='schmal'),
'''<div>
<h3>Graphic text</h3>
<ul>
<li><b>Action title:</b> a complete sentence with the key message, for example “The customer portal reaches order management only through a verified interface”. Not a topic word like “Overview”. The title takes up at most two lines; if space gets tight, the studio scales the type down to a minimum size. If the title is missing, the check reports an error; with fewer than five words, it shows a warning.</li>
<li><b>Subtitle:</b> what is shown, with unit and time period; also at most two lines.</li>
<li><b>Source:</b> appears in the footer. The studio adds the word “Source:” in front by itself; if it is already in the field, it is not doubled. If the graphic shows numbers and both source and tag are missing, the check shows a warning.</li>
<li><b>Tag:</b> “None”, “Sample values”, “Assumption”, “Proposal” or “Own assessment”. It appears as a chip in the footer. For verified numbers, choose “None”.</li>
<li><b>Footnote:</b> a short note above the footer, at most two lines.</li>
</ul>
<p>Which of these texts are visible depends on the frame in the <a href="#grafik">Graphic</a> tab. You can also edit all texts <a href="#direkt">directly on the graphic</a>.</p>
</div>''') + '''
<h3>Module fields</h3>
<p>Below the texts comes a section with the name of the visualization and the fields it needs: for charts, for example, unit, decimal places and “Highlight category”; for diagrams, nodes, connections and zones. The fields come in these types:</p>
<div class="tab"><table><thead><tr><th>Field type</th><th>How to use it</th></tr></thead><tbody>
<tr><td>Text, multi-line text</td><td>Type; the graphic redraws as you type.</td></tr>
<tr><td>Number</td><td>Type in the number format of the graphic language (German 12,5, English 12.5). An invalid number is marked at the field and not saved.</td></tr>
<tr><td>Multiple terms</td><td>Separate terms with a semicolon; the help text below the field says so, for example “Details (separated by ;)”.</td></tr>
<tr><td>Switch</td><td>Turn on or off, for example “Sort descending”.</td></tr>
<tr><td>Choice</td><td>Pick a value from the list, for example the type of a node.</td></tr>
<tr><td>Icon</td><td>A button with a preview; opens the “Choose icon” dialog (see below).</td></tr>
<tr><td>Graphic</td><td>A reference to another graphic in the project, for example the tiles in a situation report. The list shows number and title.</td></tr>
<tr><td>List</td><td>Several entries with the same structure, such as nodes, phases or risks (see below).</td></tr>
</tbody></table></div>
<p>If the visualization has a data table, a note below the fields says that the values are in the <a href="#daten">Data</a> tab and how you change text and numbers directly in the graphic. In the studio (and for recipients with full editing), it says “click a text and type”, and for columns and bars also “Drag a column or bar”. In the <a href="#empfaenger">recipient version</a> with the level “Change text and data”, it says “double-click and type”.</p>
<h3>Lists</h3>
<ul>
<li>The heading shows the number of entries, for example “Nodes (6)”. Each row shows the number and label of the entry.</li>
<li>Click a row to expand or collapse the entry; one entry is always open.</li>
<li>The buttons at the end of the row move the entry up or down, duplicate it or delete it. To bring back something you deleted, press <kbd>Ctrl</kbd>+<kbd>Z</kbd>.</li>
<li>“Item” adds a new entry at the end and expands it. It copies choice fields and assignments such as zone or lane from the last entry, so you can quickly add similar entries one after another.</li>
<li><b>Connections</b> show the names of the connected entries, for example “Web application to Portal API: calls (JSON)”.</li>
</ul>
<h3>IDs link entries</h3>
<p>Many lists have an “ID” field: a short, unique name like <code>web</code> or <code>api</code>. Other entries refer to it there, for example in “From (ID)”, “To (ID)” or “Zone (ID)”. If you change an ID, update the references to it yourself; the studio does not change them for you. If a connection points to an ID that does not exist, the check reports, for example, “Connections 3: ID db does not exist, so the connection is not drawn.”</p>
<h3>Choosing icons</h3>
<p>The “Choose icon” dialog has several tabs at the top:</p>
<ul>
<li><b>“Terms (all designs)”</b> contains 81 general terms such as cloud, server or goal. Each design shows its own matching icon for them. If you pick a term, the icon stays consistent even after you switch designs.</li>
<li>The other tabs show the icon sets of the §SYMBOLE§ with the number of icons in each.</li>
<li>The search field searches names and keywords; several words narrow the search. <kbd>Enter</kbd> picks the first match. At most 400 icons are shown; if there are more matches, narrow the search further.</li>
<li>“No icon” removes the icon.</li>
</ul>
<h3>Free scene</h3>
<p>For the “Free scene (scene language)” visualization, a text field with the scene as JSON replaces the fields. “Building blocks” explains layouts, building blocks and steps, “Check and apply” applies the scene, and “Format” indents it for readability. The check report appears below. No program code is ever run; the studio discards unknown entries.</p>
''')

# ---------------------------------------------------------------- Directly on the graphic
kap('direkt', 'You change text, values and order directly on the graphic', '''
<p>In the studio, the graphic itself is your workspace. What you change here ends up in the same fields as in the “Content” or “Data” tab, and you can undo it with <kbd>Ctrl</kbd>+<kbd>Z</kbd>. When the pointer moves over an element you can edit, a frame appears; the pointer shows whether you can type or drag. The most important moves are also listed in the “Quick guide” (“More options” menu).</p>
<h3>Click a text or number and type</h3>
''' + bild('11-direkt', 'Editing the title directly on the graphic', cap='Clicking the title opens the input field in place; below it, you see whether the text fits') + '''
<p>Clicking a title, subtitle, source, label or value label opens an input field in place, as wide as the text frame. The graphic rewraps the text instantly as you type. A double-click works the same way. If the animation is running, the studio first jumps to the end of the step.</p>
<div class="tab"><table><tbody>
<tr><td><kbd>Enter</kbd></td><td>applies and closes the field</td></tr>
<tr><td><kbd>Shift</kbd>+<kbd>Enter</kbd></td><td>line break in a text</td></tr>
<tr><td><kbd>Tab</kbd>, <kbd>Shift</kbd>+<kbd>Tab</kbd></td><td>applies and moves to the next or previous spot: first the texts at the top of the graphic, then the table row by row, then everything else in reading order</td></tr>
<tr><td><kbd>Esc</kbd></td><td>discards the input; no undo step is left behind</td></tr>
<tr><td>Click outside</td><td>applies</td></tr>
</tbody></table></div>
<ul>
<li><b>Text budget:</b> Below the field, you see whether the text fits: “Fits”, “Fits, text scaled down to 85%” or “Does not fit: shorten it”, plus the number of characters and lines.</li>
<li><b>Title:</b> If it has fewer than five words, a note reminds you to state the key message as a full sentence. For charts, up to two suggestions from the data appear, for example “Critical rises by 86% from Q1 2026 to Q4 2026, reaching 78”. Click a suggestion to put it in the field.</li>
<li><b>Numbers:</b> type them in the format of the graphic language. An invalid entry shows “Not a valid number” and is not saved.</li>
<li>If you want to select a text instead of editing it (for example, to move it), hold down <kbd>Alt</kbd> and click it.</li>
</ul>
<h3>Dragging columns and bars</h3>
<p>In “Grouped and stacked columns” and “Bars as a ranking”, you change values with the mouse:</p>
<ul>
<li><b>Drag lengthwise</b> (a column up or down, a bar right or left) to change the value. A shadow shows the new length, and a label shows the value with its unit. The value snaps to round steps that match the scale; hold down <kbd>Shift</kbd> to drag in finer steps.</li>
<li><b>Drag crosswise</b> to change the order: a frame shows the target position, and when you let go, the row moves there in the data table. This only works if the visualization does not sort by itself; in “Bars as a ranking”, “Sort descending” is on by default and must be turned off for this.</li>
<li><b>Plus at the axis:</b> Next to the last column (for bars, below the axis) there is a plus sign. It adds the next row and opens its label right away. The studio continues the series: after “Q4 2026” comes “Q1 2027”, after “Mar” comes “Apr”, after “Phase 3” comes “Phase 4”; otherwise the row is called “New”. It copies the values from the last row. The tooltip on hover names the next label, for example “Add: Q1 2027”.</li>
</ul>
<p>In time slider mode of the playback bar, dragging and the plus sign are turned off, because several periods are layered there.</p>
<h3>Click an element: the element toolbar</h3>
''' + bild('12-element-leiste', 'Toolbar on the selected bar', cap='Clicking a bar selects it; the toolbar with the most common commands appears above it') + '''
<p>Clicking a column, bar, card or other element selects it (dashed frame). A toolbar appears above it, or below it if space is short. The tab on the right does not change.</p>
<div class="tab"><table><thead><tr><th>Button</th><th>Effect</th></tr></thead><tbody>
<tr><td>“Value” or “Text”</td><td>opens the input field, like <kbd>Enter</kbd> or <kbd>F2</kbd></td></tr>
<tr><td>“Highlight”</td><td>highlights the category (“Highlight category” field); a second click removes the highlight. Only for visualizations with this field.</td></tr>
<tr><td>Arrows</td><td>one position forward or back, if the visualization does not sort by itself</td></tr>
<tr><td>“Duplicate”</td><td>copies the row directly after it, and the label gets the suffix “(2)”; for an additional element, a slightly offset copy is created</td></tr>
<tr><td>Trash can</td><td>removes the row from the data table (the last row stays) or removes the additional element; other elements are hidden</td></tr>
<tr><td>“Step”</td><td>“Appears from step” menu: “Automatic” (as the module intends) or a specific step</td></tr>
<tr><td>“…”</td><td>opens all properties in the <a href="#element">Element</a> tab</td></tr>
</tbody></table></div>
<p><b>A digit overwrites the value:</b> When an element with a number is selected, typing a digit, a comma, a period or a minus sign starts the input right away and replaces the old value. <kbd>Esc</kbd> clears the selection.</p>
<h3>Pasting with <kbd>Ctrl</kbd>+<kbd>V</kbd> on the stage</h3>
''' + bild('13-einfuegen-vorschau', 'Preview after pasting an Excel range', cap='After pasting, the studio shows how the content would look in matching visualizations') + '''
<p>If the cursor is not in an input field, <kbd>Ctrl</kbd>+<kbd>V</kbd> pastes the clipboard content into the current graphic. The studio recognizes what it is:</p>
<ul>
<li><b>Table:</b> a range from Excel, rows with semicolons, or rows like “North 12%”. A first row without numbers counts as the heading. If the headings match the columns of the visualization, their order does not matter; otherwise the studio assigns them in sequence and shows the assignment in the dialog. Years, running numbers and postal codes are labels; year and month in two columns become one time axis. Simple visualizations leave out a row or column named “Total” or “Sum”, and the dialog says so. The studio reads the unit from the heading (“Revenue in EUR m”, “Rate (%)”) or from the cells (“€1,200”). If years or quarters are in the column headings, the studio flips the table so that time runs along the axis. A single column of numbers works too.</li>
<li><b>Bullet points:</b> at least two rows without numbers; bullets and numbering are dropped. They replace the entries of the first list in the visualization, for example the nodes; icons and connections of the existing entries stay where possible. If the visualization has no list, the studio tells you.</li>
</ul>
<p>The “Paste” dialog shows what was recognized (for example “Table detected: 3 rows under ‘Region’, 2 series (Revenue, Costs)”) and, for tables, up to six matching visualizations as a preview; if the content fits the current visualization, it comes first as “This visualization”. Below the choice you can read what the selected visualization leaves out (“Not included: South, West”) and which figures do not come from your table, such as “Price per unit 49”; change these afterwards in the “Content” tab. Choose a preview and “Apply”. With “Add as a new graphic after this one instead of replacing it”, the current graphic stays unchanged; the new one gets a title suggestion from the data. For a graphic with sample values the switch is already on, and the title, source, steps, unit, targets and budgets of the sample do not move along. If you replace the numbers of your own graphic, its title and source stay: check whether both still fit.</p>
<p><b>Dragging files onto the stage:</b> An Excel workbook (.xlsx, .xlsm), CSV or text file that you drag onto the graphic opens the same dialog. From a workbook, the studio takes the first sheet with content; to choose a specific sheet, use <a href="#daten">“Load file (Excel, CSV)”</a>.</p>
<h3>Command palette with <kbd>Ctrl</kbd>+<kbd>K</kbd></h3>
''' + bild('14-befehlszeile', 'Command palette with a command entered', cap='The command palette suggests matching commands as you type') + '''
<p><kbd>Ctrl</kbd>+<kbd>K</kbd> or the “Ctrl+K” button (on the Mac “⌘+K”) in the bar above the stage opens the command palette. Type a command or content; up to 14 matching commands appear below. The search covers the name and description of each command, and all typed words must appear. <kbd>↓</kbd> or <kbd>Tab</kbd> and <kbd>↑</kbd> or <kbd>Shift</kbd>+<kbd>Tab</kbd> select, <kbd>Page Down</kbd> and <kbd>Page Up</kbd> jump by five, <kbd>Enter</kbd> runs the command, and <kbd>Esc</kbd> closes. You can click the examples at the bottom.</p>
<p>Which commands appear depends on the graphic:</p>
<div class="tab"><table><thead><tr><th>Input</th><th>Command</th><th>When</th></tr></thead><tbody>
<tr><td><code>add Q1 2027</code>, <code>North add</code>, <code>add North</code></td><td>Add row “Q1 2027”, with the values of the last row</td><td>Visualization with a data table</td></tr>
<tr><td><code>add new row</code></td><td>Add a row with the next label, for example “Add row: Q1 2027”</td><td>Data table</td></tr>
<tr><td><code>Q4 2026 High = 160</code></td><td>“Set Q4 2026, High to 160”; without a column name (<code>Q4 2026 = 160</code>), the first number column is used</td><td>Data table</td></tr>
<tr><td><code>unit EUR m</code></td><td>Set unit to “EUR m”</td><td>Visualization with a “Unit” field</td></tr>
<tr><td><code>title Costs have been falling since March</code></td><td>Set title</td><td>always (from three characters of title text)</td></tr>
<tr><td><code>highlight</code></td><td>one command per label, such as Highlight “Q2 2026”, plus “Remove highlight”</td><td>Visualization with “Highlight category”</td></tr>
<tr><td><code>title</code></td><td>“Edit title”, “Edit subtitle”, “Edit source” (open the field on the graphic); “Title from the data: …” applies a suggestion</td><td>always, suggestions for charts</td></tr>
<tr><td>Name of a switch, for example <code>stacked</code></td><td>“Stacked: turn on” or “…: turn off”</td><td>for each switch of the visualization</td></tr>
<tr><td><code>next</code></td><td>“Next open spot in the template”</td><td>as long as template sample text remains</td></tr>
<tr><td><code>as</code>, <code>line</code>, <code>treemap</code></td><td>Show as “Bars as a ranking”: the same content in a different form; from three letters on, all visualizations are searched</td><td>Table of labels and numbers</td></tr>
<tr><td><code>data</code>, <code>form</code></td><td>“Show data sheet”, “Show other forms”; if one of them is open, “Hide …”</td><td>“Show data sheet” for visualizations with a data table, “Show other forms” for a table of labels and numbers; “Hide …” always</td></tr>
<tr><td><code>new graphic</code>, <code>undo</code>, <code>check</code></td><td>“New graphic”, “Undo”, “Redo”, “Open check”</td><td>always</td></tr>
<tr><td><code>pres</code>, <code>export</code>, <code>save</code></td><td>“Present”, “Export”, “Save”</td><td>always</td></tr>
<tr><td><code>go to</code> or words from a title</td><td>“Go to 3: …” switches to another graphic in the project</td><td>always</td></tr>
</tbody></table></div>
<p>The commands also understand German words: <code>Einheit</code>, <code>Titel</code>, <code>anfügen</code>, <code>hinzufügen</code>. Type numbers in the format of the graphic language.</p>
<h3>Open spots in the template</h3>
<p>When you create a graphic with sample content, the studio underlines the texts that still come from the template. Above the graphic, a button shows your progress, for example “3 of 8 · Next spot”; clicking it opens the next open spot for typing. If only the sample numbers are left, the data sheet opens. The cross next to it hides the markers for this graphic. The check reports leftover sample text as a warning, or only as a note while the graphic is tagged “Sample values”.</p>
<h3>Moving elements</h3>
<ul>
<li><b>Drag:</b> Drag the selected element with the mouse to its new place. The studio saves the move as an adjustment; in the “Element” tab you see it under “Horizontal offset” and “Vertical offset”, and “Reset adjustments” removes it. Additional elements simply get a new position.</li>
<li><b>Keyboard:</b> <kbd>Alt</kbd>+arrow keys move the selected element by 4 pixels, with <kbd>Shift</kbd> by 20 pixels of the graphic canvas.</li>
<li>Columns and bars change their value when you drag them. To move them instead, click them while holding down <kbd>Alt</kbd> and drag them while holding down <kbd>Alt</kbd>. You select and drag texts the same way with <kbd>Alt</kbd>+click.</li>
</ul>
<h3>Dragging risks in the heat map</h3>
<p>In the “Risk heat map 5×5”, click a risk circle and drag it to another cell; you can grab it by the circle or by its number. The studio applies the likelihood and impact of the cell and reports them, for example “R1: likelihood 3, impact 4”. In the first step (gross risk), you change the values before mitigation; from the second step on (residual risk) and with the “Everything at once” animation plan, you change the values after mitigation, and the message then ends with “(after mitigation)”.</p>
''')

# ---------------------------------------------------------------- Data
kap('daten', 'Numbers live in the data table and come fastest from Excel', bild('20-daten', 'Data tab', cap='The “Data” tab with column types and tools') + '''
<p>The “Data” tab appears for all visualizations with a data table. For visualizations without a table, such as diagrams, all content is in the <a href="#inhalt">Content</a> tab.</p>
<h3>Editing the table</h3>
<ul>
<li><b>Cells:</b> click and type. <kbd>Enter</kbd> moves one row down, <kbd>Shift</kbd>+<kbd>Enter</kbd> one row up. <kbd>Alt</kbd>+<kbd>↑</kbd> or <kbd>Alt</kbd>+<kbd>↓</kbd> moves the row.</li>
<li><b>Row number:</b> opens a menu with “Move up”, “Move down”, “Insert row above”, “Insert row below”, “Duplicate row” and “Delete row”. The cross at the end of the row also deletes it.</li>
<li><b>Column name:</b> type over it in the column header; it appears in the legend and in tooltips. The cross at the top right deletes the column; required columns of the module do not have one.</li>
<li><b>Buttons below the table:</b> “Row” adds an empty row. “Column” is available for visualizations with any number of series. “Period” creates the column for the time slider (see below). “Fill in countries” is available for maps: the button writes all countries or regions of the area into the table, so only the values are missing. The next section describes “Paste from Excel”, “Load file (Excel, CSV)” and “CSV”.</li>
</ul>
<h3>Column types</h3>
<p>Below each column name, you choose the type:</p>
<div class="tab"><table><tbody>
<tr><td>Text</td><td>Labels, for example categories or quarters</td></tr>
<tr><td>Number</td><td>Values; additional number columns become additional series with their own legend entries. When you switch a column to “Number”, the studio reads existing entries as numbers.</td></tr>
<tr><td>Period</td><td>Points in time for the time slider</td></tr>
<tr><td>Choice</td><td>Fixed values set by the module, for example a status; the cell shows a drop-down list</td></tr>
</tbody></table></div>
<p>Required columns of the module (for example “Category”) are fixed; only number columns can be switched there.</p>
<h3>Numbers follow the language of the graphic</h3>
<p>You type and read numbers in the format of the language the graphics are in (see <a href="#sprache">Language</a>):</p>
<div class="tab"><table><thead><tr><th></th><th>German</th><th>English</th></tr></thead><tbody>
<tr><td>Decimal number</td><td>12,5</td><td>12.5</td></tr>
<tr><td>with thousands separator</td><td>1.234,5</td><td>1,234.5</td></tr>
<tr><td>“1.250”</td><td>one thousand two hundred fifty</td><td>one point two five</td></tr>
<tr><td>“1,250”</td><td>one point two five</td><td>one thousand two hundred fifty</td></tr>
</tbody></table></div>
<p>Percent and currency signs, spaces and a trailing unit (“3.2m”, in German “3,2 Mio.”) are ignored when reading; the minus sign − and parentheses for negative values are recognized. The studio reads unambiguous notations the same way in both languages: “0.125” is always one eighth. If a pasted table contains such a value, its decimal mark also applies to ambiguous values like “1.250”. Dates and times are not numbers. An entry that is not a number is marked at the field and not saved. If you switch the language of the graphics, the table shows the same values in the other format.</p>
<h3>An empty cell is not zero</h3>
<p>If a value is missing, leave the cell empty; “n/a”, “–” and “#N/A” from Excel also count as empty. The graphic draws nothing there and calculates without this value, and the check tells you how many values are missing. If you really mean zero, enter 0.</p>
<h3>Pasting from Excel</h3>
<ul>
<li><b>Paste into a cell:</b> Select a range in Excel, copy it, click a cell and press <kbd>Ctrl</kbd>+<kbd>V</kbd>. The table is filled from this cell on and gets more rows if needed, and for visualizations with any number of series also more columns. If the first copied row contains only text or years and the second contains numbers, the studio uses the first row as column headings. Columns that no longer fit into the table are left out, and the studio tells you. The message offers “Undo”.</li>
<li><b>“Paste from Excel”</b> opens the “Paste data from Excel” dialog for whole tables. There are two switches: “First row contains headings” and “Replace existing data” (both on by default). When replacing, required columns keep their role and take the new heading; other columns become number columns if they contain only numbers, otherwise text columns. A column with the heading Period, Quarter, Month or Year (not the first one) becomes the period column. Without replacing, the rows are appended.</li>
<li><b>“CSV”</b> exports the data as a CSV file: German with semicolons and decimal commas, English with commas and decimal points.</li>
</ul>
<h3>Loading an Excel workbook or CSV file</h3>
''' + zwei(bild('23-excel-blatt', 'Choose a sheet', breite=700, cap='If there are several sheets, the studio asks which one to use', klasse='schmal'), bild('24-excel-einfuegen', 'Check and apply the data', breite=700, cap='The values appear for you to check; then choose “Apply”', klasse='schmal')) + '''
<ol class="schritte">
<li>Choose “Load file (Excel, CSV)” and open the file: a workbook (.xlsx, .xlsm), or a CSV, TSV or text file.</li>
<li>If the workbook has several sheets, pick the sheet in the “Choose Excel sheet” dialog; the list shows the number of rows for each sheet. Choose “Next”.</li>
<li>The values appear in the “Paste data from Excel” dialog. Check the switches, then choose “Apply”.</li>
</ol>
<p>The studio reads the displayed values. Formulas, macros and references to other files are ignored. Numbers appear in the format of the graphic language, percentages as Excel shows them (12.5%), times as 14:30, and dates as 14.05.2026 in German and 2026-05-14 in English. CSV files may be saved in UTF-8 or in the Western European Windows format; umlauts and accents are correct in both cases. The old .xls format cannot be read; save the file in Excel as .xlsx or .csv. The file never leaves your computer.</p>
<h3>Data sheet below the graphic</h3>
''' + bild('21-datenblatt', 'Data sheet below the graphic', cap='The data sheet below the graphic: cell and element light up together') + '''
<p>The “Data” button in the bar above the stage shows the table directly below the graphic. This way you see values and graphic at the same time, even when the properties on the right are collapsed.</p>
<ul>
<li>When you hover over a cell or place the cursor in it, the matching element in the graphic lights up; when you hover over an element, its cell lights up.</li>
<li>You can edit column names and cells, and the trash can removes a row. “Row”, “Column” (for suitable visualizations) and “Paste from Excel” work as in the tab. To paste an Excel range, click a cell and press <kbd>Ctrl</kbd>+<kbd>V</kbd>.</li>
<li>If the visualization has no data table, the data sheet says so and points you to the “Content” tab.</li>
</ul>
<h3>“Other form”: the same content in a different visualization</h3>
''' + bild('22-andere-form', 'Other form', cap='“Other form” shows the content of the graphic in other matching visualizations') + '''
<p>The “Other form” button shows up to eight other visualizations with the same content below the graphic. The studio only shows forms that the data fits cleanly: no warnings, no text that is too long. For time series, trend forms come first; otherwise rankings and shares.</p>
<ul>
<li>Click one to switch the visualization. Title, subtitle, source, footnote, tag, format, frame, values and additional elements move along, as do unit, decimal places and highlight if the new visualization has these fields. Pace, hold time and the interaction switches stay as they are.</li>
<li>The step captions (title, text, note and hold time per step) move along if the new visualization has the same number of steps. The animation plan starts with the default of the new visualization. Adjustments to individual elements (color, offset, step) are dropped.</li>
<li>The message “Now as …” says what is dropped, for example “The captions do not match the new number of steps and are dropped”, and offers “Undo”, which also brings back what was dropped.</li>
<li>“Other form” is available for graphics with a table of labels and numbers, not for tables with periods. You find all visualizations under “New”.</li>
</ul>
<p>The data sheet and “Other form” share the space below the graphic; only one of them is open at a time. You can also reach both through the <a href="#direkt">command palette</a>.</p>
<h3>Time slider: playing periods one after another</h3>
''' + bild('25-zeitregler', 'Time slider during playback', cap='The districts in the sample project move across the chart year by year; the playback bar shows “Time slider”') + '''
<ol class="schritte">
<li>In the “Data” tab, use “Period” to create a column of type Period.</li>
<li>Enter the rows for each period, for example five areas for July, then the same five for August. The order of the periods follows their first appearance in the table.</li>
<li>In the playback bar, switch the selection from “Steps” to “Time slider”. The chips now show the periods; “Play” transitions smoothly from period to period, and the arrow keys jump by one period. The setting is saved with the graphic.</li>
</ol>
<p>The selection only appears once the table contains at least two periods. The “Graphic” tab shows the detected periods. Without the time slider, the graphic, preview, check and exports show the state of the last period.</p>
<p>Twelve modules support the time slider: Grouped and stacked columns, Bars as a ranking, Relationship of two measures (scatter, bubbles), Values as a color matrix (heatmap), Shares as areas (treemap), 2×2 matrix with positions, Top N ranking, Age structure, Moving bubbles over time, Yield curve over time, Values per country (choropleth map) and Quantities per country as circles on the map. In the <a href="#module">module overview</a>, they are marked “Time slider available”.</p>
<p>When you export, choose “Sequence: Time slider (periods)” for video and “Sequence: Time slider” for GIF; for PowerPoint with an animated sequence, “Time slider as animation: one step per period” turns the periods into click steps.</p>
''')

# ---------------------------------------------------------------- Animation
kap('animation', 'You build the animation in the “Steps” tab as a sequence of ideas', zwei(
bild('30-schritte', 'Steps tab', breite=404, cap='The “Steps” tab', klasse='schmal'),
'''<div>
<h3>Structure</h3>
<ul>
<li><b>Animation plan:</b> Each module offers suitable plans, for columns for example “One step per series”, “One step per category” and “Everything at once”. The plan determines which elements appear in which step. You can also assign individual elements to a step in the “Element” tab or through the element toolbar.</li>
<li><b>Pace:</b> “Slow”, “Normal” or “Fast”. It applies to effects and transitions: “Slow” makes them 35% longer, “Fast” makes them 35% shorter. The hold time stays the same.</li>
<li><b>Hold time per step (s):</b> how long a step stays on screen during playback; the default is 2 seconds. Video and GIF export use this value as the default. You can set a different value for each step.</li>
</ul>
<h3>Steps</h3>
<p>The heading shows the number of steps, for example “Steps (4)”. For each step:</p>
<ul>
<li><b>Title:</b> appears in the step chip of the playback bar and in the notes.</li>
<li><b>Caption and speaker text:</b> appears below the playback bar, as subtitles in presentations and videos, in the subtitle file, in the PowerPoint notes and in the scroll version. Use one or two sentences, about ten seconds when spoken. If it is missing for several steps, the check shows a note.</li>
<li><b>Hold time:</b> leave empty for the default.</li>
<li>A gray note says whether the step works “with highlight” or “with camera move”, or was “added automatically” or “added by you”.</li>
</ul>
</div>''') + '''
<h3>Buttons for each step</h3>
<div class="tab"><table><tbody>
<tr><td>Play icon</td><td>“Play step”: jumps to the step and plays it.</td></tr>
<tr><td>Pointer icon</td><td>turns on <b>assign mode</b>: when you then click elements in the graphic, they appear in this step; the message names the element in readable form, for example “Element ‘…’ assigned to step 2”. A note in the tab shows that the mode is active; a second click on the icon or <kbd>Esc</kbd> ends it.</td></tr>
<tr><td>Trash can</td><td>appears on the last step if you added it yourself or the studio added it, and removes it. Elements assigned to it then appear in the step before.</td></tr>
<tr><td>“Step” (in the heading)</td><td>adds another step, for example for a conclusion with a callout.</td></tr>
</tbody></table></div>
<h3>What the animation does by itself</h3>
<ul>
<li><b>Effects</b> match the shape: bars grow, lines draw themselves, cards fade in. In the “Element” tab, you can choose a different effect for each element (list below). Elements in the same step appear one after another with a slight delay.</li>
<li><b>Highlight:</b> Where a plan sets a focus, the other elements recede; title and frame stay unchanged. If the sequence ends with a highlight, the studio adds an “Overall picture” step in which everything is equally visible again. If you don’t need it, remove it with the trash can.</li>
<li><b>Camera:</b> Some visualizations zoom into a detail, for example “Zoom into a detail (magnifier)” with the “Zoom into the magnifier at the end” switch, or the free scene with the <code>kamera</code> setting.</li>
<li><b>Transitions:</b> When you change content, the graphic transitions smoothly to the new state.</li>
<li><b>Reduce motion:</b> If “Reduce motion” is set in your operating system, the studio just fades all elements in briefly, with no delay and no smooth transitions.</li>
</ul>
<h3>Effects</h3>
<div class="tab"><table><tbody>
<tr><td>Automatic</td><td>as the module intends</td></tr>
<tr><td>Fade in</td><td>the element appears smoothly</td></tr>
<tr><td>Grow</td><td>columns, bars and areas grow from the baseline</td></tr>
<tr><td>Draw line</td><td>lines and outlines draw themselves; filled areas fade in instead</td></tr>
<tr><td>Slide in</td><td>the element slides into place</td></tr>
<tr><td>Reveal</td><td>the element is uncovered from one side</td></tr>
<tr><td>Count up</td><td>numbers count up; only for numbers, otherwise Fade in</td></tr>
<tr><td>Follow path</td><td>the element moves along a path; only where a path exists</td></tr>
<tr><td>Instant</td><td>the element appears without motion</td></tr>
</tbody></table></div>
<h3>Playback bar</h3>
<p>The playback bar below the stage plays the graphic. In the “View” menu, you can show and hide the playback bar, timeline and caption individually.</p>
<div class="tab"><table><tbody>
<tr><td>To the start, Previous step, Next step, To the end</td><td>check step by step; also with <kbd>Home</kbd>, <kbd>←</kbd>, <kbd>→</kbd>, <kbd>End</kbd> as long as the cursor is not in an input field. Going forward plays the step; going back jumps without animation.</td></tr>
<tr><td>“Play”, “Pause”</td><td>all steps with hold time; <kbd>Space</kbd> starts and stops</td></tr>
<tr><td>Step chips</td><td>jump directly to a step and play it. From four steps on, the chips show only the number, and the current step also shows its title; the full title appears on hover.</td></tr>
<tr><td>“Steps” or “Time slider”</td><td>playback mode; only for graphics with at least two periods (see <a href="#daten">Data</a>)</td></tr>
<tr><td>Pace</td><td>“Slow pace”, “Normal pace”, “Fast pace”; the same setting as in the “Steps” tab, saved with the graphic</td></tr>
<tr><td>“Loop”</td><td>“Play” starts over from the beginning at the end; applies to the current session and is not saved</td></tr>
<tr><td>Timeline</td><td>use the slider to jump to any point in the animation; next to it, “1.5 of 12.0 s”</td></tr>
<tr><td>Line below</td><td>“Caption: …” of the current step, with the time slider “Period: …”</td></tr>
</tbody></table></div>
''')

# ---------------------------------------------------------------- Element
kap('element', 'You adjust or add individual elements in the “Element” tab', bild('31-element', 'Element tab with a selected bar', cap='A bar is selected (dashed frame); the “Element” tab shows its settings') + '''
<h3>Selecting</h3>
<ul>
<li><b>Click</b> an element to select the whole group it belongs to, for example a card with icon and text. A dashed frame shows the selection, and the <a href="#direkt">element toolbar</a> appears above it. Clicking a text, however, opens the input field right away.</li>
<li><b><kbd>Alt</kbd>+click</b> selects a single part, including a text, without opening the input field.</li>
<li>You open the “Element” tab with “…” in the toolbar or through the tab itself. With nothing selected, it shows a note, the list of additional elements with “Select”, and the hidden elements with “Show”.</li>
<li><kbd>Esc</kbd> clears the selection.</li>
</ul>
<h3>Element settings</h3>
<p>The heading names the element in readable form, for example “Element Q1 2026 · Critical”.</p>
<div class="tab"><table><tbody>
<tr><td>Content</td><td>Text or value of the element, if it has one; the change goes into the content or data of the graphic.</td></tr>
<tr><td>Color</td><td>“Default” or a color role of the design: Primary color, Accent, Text, Muted text, Light line, Strong line, Surface, Light surface, Background, Positive, Negative, Threshold, Series 1 to 6, Status good, Status warning, Status critical, Status open, or None. There are no free color values; this way the element fits every <a href="#gestaltung">design</a>.</td></tr>
<tr><td>Appears in step</td><td>“Default” or a specific step; overrides the animation plan for this element.</td></tr>
<tr><td>Effect</td><td>one of the effects from the <a href="#animation">Animation</a> chapter.</td></tr>
<tr><td>Tooltip</td><td>Text that appears on hover; it replaces the tooltip the module would otherwise show.</td></tr>
<tr><td>Horizontal offset, Vertical offset</td><td>Fine adjustment in pixels of the graphic canvas (1920 × 1080 at 16:9). Dragging and <kbd>Alt</kbd>+arrow keys write their values here.</td></tr>
<tr><td>“Hide”</td><td>hides the element; show it again under “Hidden elements”. <kbd>Delete</kbd> does the same.</td></tr>
<tr><td>“Reset adjustments”</td><td>removes all your own changes to this element.</td></tr>
</tbody></table></div>
<p>Color, effect and tooltip apply to the selected element itself. Step, offset and hiding apply to the element with all its parts.</p>
<h3>Inserting additional elements</h3>
''' + bild('32-extra', 'Callout inserted', cap='A callout was added from the insert bar and can be dragged and resized') + '''
<p>Under “Insert”, the bar above the stage offers eight additional elements: <b>Text, Callout, Rectangle, Highlight, Circle, Line, Arrow and Icon</b>. The element appears in the middle of the graphic, in the step currently shown; it is selected right away, and the “Element” tab opens. Text and callout come with the placeholder “Text” or “Note”, and the icon starts with the term “Goal”; the highlight is a frame in the focus color that draws itself.</p>
<ul>
<li>Drag the element to its place; the square at the bottom right changes the size. For lines and arrows, it changes length and direction.</li>
<li>You change the text of an additional element with a click directly on the graphic or in the “Element” tab. Because clicking the text opens the input field, select text and callouts with <kbd>Alt</kbd>+click to move them.</li>
<li>The “Element” tab contains: “Text” (for text and callouts), “Icon” (for icons), “Color” (“Default” or a color role), “Size” (Default, Title, Subtitle, Text, Label, Small, Large number) and “Bold” for texts, “Left”, “Top”, “Width”, “Height”, “Appears in step”, “Effect” and “Tooltip on hover”. “Delete” removes the element.</li>
<li>In the element toolbar, “Duplicate” copies it with a slight offset; the trash can and <kbd>Delete</kbd> remove it.</li>
</ul>
<div class="box">Keep lines and arrows horizontal or vertical. The <a href="#pruefung">check</a> reports a slanted additional line or arrow as a warning; “Fix” aligns it horizontally or vertically along its longer side.</div>
''')

# ---------------------------------------------------------------- Graphic
kap('grafik', 'You set visualization, format, accessibility and interaction in the “Graphic” tab', zwei(
bild('33-grafik', 'Graphic tab', breite=404, cap='The “Graphic” tab', klasse='schmal'),
'''<div>
<h3>Visualization</h3>
<ul>
<li>At the top are the name and short description of the visualization.</li>
<li><b>“Change”</b> opens the module library as “Change visualization” and shows the graphic in a different visualization. Whatever both visualizations have in common stays. If the data table fits the new visualization, title, texts and values move along as with <a href="#daten">“Other form”</a>, plus pace, hold time and interaction. Otherwise, title, subtitle, source, footnote, tag, format, frame, additional elements, unit and decimal places stay, and the data stays if the columns match; the other content of the new visualization starts empty. If you turn on “Use sample content (replaces title and content)”, the sample content of the new template replaces the graphic instead, including the title. The message “Now as …” offers “Undo”.</li>
<li><b>“Save as building block”</b> stores the graphic with its content under a name in the project. It appears in the module library under “Building blocks” and goes into the file with “Save” (see <a href="#anlegen">Creating new graphics</a>).</li>
</ul>
<h3>Canvas</h3>
<ul>
<li><b>Format:</b> 16:9 (1920 × 1080), 4:3 (1440 × 1080), 1:1 (1080 × 1080), 9:16 portrait (1080 × 1920) or A4 landscape (1754 × 1240).</li>
<li><b>Slide parts:</b> “Half slide”, “Two thirds of the slide”, “One third of the slide”, “Half slide, landscape” and “Quarter of the slide” fill only part of a 16:9 slide, leaving room for your own content next to it. “Position on the slide” sets where the graphic sits in PowerPoint (left, right, top, bottom or a corner); the rest of the slide stays free. “Content size” (100 to 50%) scales type and shapes down so that more fits into the part; the check names the smallest font size on the slide. Images, SVG and PDF contain only the graphic.</li>
<li><b>Several pieces of content on one slide:</b> “Turn into a slide with several parts” places the graphic as the first part in a “Slide with several parts”; the same visualization is also in the module library. The slide has a shared action title and a “Layout” of fields: two halves, two thirds and one third, three columns, top and bottom, large on the left with two small ones, or four fields. You fill an empty field with a click: with “Text block” (free text with paragraphs, bullet points and an optional large key figure), with “Choose a chart …” from the gallery, or with an existing graphic (“Move here: …”). Clicking a part, on the stage or in the graphic list, opens it for editing: content, data, steps and elements as for any graphic, while the rest of the slide stays visible. Instead of a title, each part has a short “Heading”. Under “Part of a slide”, you change the field, set the “Content size” or choose “Take out of the slide”; the part then becomes a graphic of its own again. The animation plan of the slide builds it up part by part, with the steps of each part, or shows everything at once. The check names empty fields and parts that barely fill their field.</li>
<li><b>Frame:</b> “With title, subtitle and source”; “Graphic and source only” if the title is on the slide; “Graphic only” without header and footer.</li>
</ul>
</div>''') + bild('34-folie', 'Slide with several parts', cap='Slide with several parts: the chart on the left, the chosen text block at the top right, an empty field below it; the graphic list shows the parts under the slide') + '''
<div class="box"><b>“Change” or “Other form”?</b> “Change” offers all visualizations. <a href="#daten">“Other form”</a> only shows visualizations that the content fits cleanly, and with the same number of steps it also takes the captions along. You can undo both with <kbd>Ctrl</kbd>+<kbd>Z</kbd>.</div>
<h3>Accessibility</h3>
<p><b>Alt text:</b> If the field stays empty, the studio generates the text from title and content; the suggestion appears in gray in the field. “Use suggestion” writes it into the field so you can edit it. The alt text is carried over into SVG, PDF, PowerPoint and HTML and read aloud by screen readers.</p>
<h3>Interaction</h3>
<p>Four switches, all on by default, apply to the studio, presentations and recipients:</p>
<div class="tab"><table><tbody>
<tr><td>“Tooltips on hover”</td><td>shows a tooltip with the name and values of the element on hover</td></tr>
<tr><td>“Highlight connected elements”</td><td>when you hover over a node, elements that are not connected recede; over a legend entry, all other series recede</td></tr>
<tr><td>“Show and hide series via the legend”</td><td>clicking a legend entry hides the series; a “hidden: …” chip above the graphic brings it back</td></tr>
<tr><td>“Filter by clicking a category”</td><td>clicking a category shows only its values; the “Filter: …” chip removes the filter. The switch applies to all visualizations with filterable categories, that is, with elements linked to a column of the data table, such as columns; in a situation report, one click filters all tiles.</td></tr>
</tbody></table></div>
<p>In the studio, a click selects an element for editing, so try out filters and jumping through the tiles of a situation report (with the “Back” chip) in the <a href="#praesentieren">presentation</a>. The legend also responds in the studio.</p>
<h3>Time slider</h3>
<p>For modules with a time slider, this section shows which periods the studio has detected, for example “4 periods detected: Jul, Aug, Sep, Oct”, or explains how to create a “Period” column. The steps are in the <a href="#daten">Data</a> chapter.</p>
<h3>What is not in the “Graphic” tab</h3>
<p>Design and language apply to the whole project and have their own menus (see <a href="#gestaltung">Design</a> and <a href="#sprache">Language</a>). You duplicate, move and delete a graphic in the <a href="#liste">graphic list</a>, and you change several graphics at once with “Edit multiple graphics”.</p>
''')
