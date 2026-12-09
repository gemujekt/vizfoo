# Chapters “regeln”, “module” and “betrieb” (included by handbuch.py)
# available: kap(), bild(), zwei(), ed(), E, modultabelle(), vorlagentabelle(), FAKTEN, NAME, EDITION, HB

# ------------------------------------------------------------------ Design rules
# An edition can prepend its own rows in manual.json under "regeln": [[rule, implementation, your part], …]
_regeln_ed = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td></tr>' % tuple(z) for z in ed('regeln', []))
kap('regeln', 'The studio applies most design and writing rules for you', '''
<p>The studio keeps content and design apart. You decide what a graphic says. Colors, fonts, spacing, line routing and animation follow fixed rules of the chosen design. That is why there are no free color values and no free choice of font per element. Your own colors and fonts come from a custom design for the whole project (see <a href="#gestaltung">Designs</a>).</p>
''' + ed('regelnEinleitung', '') + '''
<div class="tab"><table><thead><tr><th>Rule</th><th>How the studio applies it</th><th>Your part</th></tr></thead><tbody>
''' + _regeln_ed + '''
<tr><td>Colors come from the color roles of the design</td><td>Primary color, accent, data series, traffic light and grays come from the design. In the “Element” tab, you only pick a color role.</td><td>None</td></tr>
<tr><td>At most one highlight per graphic</td><td>Modules use fields such as “highlight” or “recommended” to highlight exactly one spot. The other elements step back.</td><td>Pick the most important spot</td></tr>
<tr><td>Connectors straight or at right angles; several sources share one connector bar</td><td>Diagrams route at right angles. The check reports diagonal connectors unless the module explicitly provides for them.</td><td>None</td></tr>
<tr><td>Contrast at least 4.5:1, color never the only cue</td><td>Text colors are darkened when needed. Status always also appears as a shape and a word. The check measures the contrast.</td><td>None</td></tr>
<tr><td>Minimum font size</td><td>Text is never shrunk below the minimum size. The check reports text that is too long as overflow.</td><td>Keep text short</td></tr>
<tr><td>Icons from the §SYMBOLE§</td><td>The icon picker contains only this library. p&c can only use terms from it.</td><td>Pick a fitting term</td></tr>
<tr><td>Action titles instead of topic headings</td><td>The check reports short topic titles such as “Overview”.</td><td>Phrase the key message as a sentence</td></tr>
<tr><td>Source and tags for numbers</td><td>The check reports data charts without a source. Sample values, assumptions and proposals appear as a tag.</td><td>Enter the source</td></tr>
<tr><td>Number format of the language</td><td>German graphics write 1.234,5 and 12,5 %, English ones 1,234.5 and 12.5%. Axes, labels and exports follow the language of the graphic.</td><td>Use the same format in your own text</td></tr>
<tr><td>No em dashes, no words in capital letters except abbreviations</td><td>The check reports both and offers a fix.</td><td>Add your own abbreviations in the project settings</td></tr>
<tr><td>Address readers as “you”, factual and active</td><td>Interface text and p&c briefs follow this rule.</td><td>Keep it up in your own text</td></tr>
</tbody></table></div>
''')

# ------------------------------------------------------------------ Module list
_n = FAKTEN.get('module', 256)
_z = FAKTEN.get('zeitregler', 0)
kap('module', 'The %d modules cover numbers, comparisons, structures, processes, plans, risks, decisions and strategy' % _n, '''
<p>The modules are sorted by the purpose of the graphic, just like the tabs of the module library. p&c uses the key below the name in the <code>modul</code> field. You can also find a module in the module library by searching for its key. “Time slider available” means the module can play periods one after another (%d modules). The “Animation plans” column lists the build-up plans for the animation; the first one is the default.</p>
''' % _z + zwei(bild('m-kernbotschaft', 'Key message with reasoning', breite=900, cap='Key message: statement at the top, arguments along a connector bar, evidence below'),
                 bild('m-optionen', 'Option assessment', breite=900, cap='Option assessment: weighted criteria, total score, recommendation highlighted'), spalten='1fr 1fr')
  + zwei(bild('m-topo', 'Data landscape with contour lines', breite=900, cap='Topo: contour lines from scattered data points'),
         bild('m-earnedvalue', 'Earned value analysis', breite=900, cap='Earned value: variances at the cutoff date, forecast dashed'), spalten='1fr 1fr')
  + modultabelle())

# ------------------------------------------------------------------ Operation
_datei = '§DATEI§'
_ed_build = ed('build', 'python3 build.py')
_ed_test = ed('test', 'node tests/testsuite.js')
_ed_ordner = ed('editionOrdner', 'editions/neutral')
kap('betrieb', 'For maintainers: structure, build, tests, manual and distribution', '''
<h3>How the file is built</h3>
<ul>
<li>All program parts, libraries, fonts and icons sit gzip-compressed inside the one HTML file. When you open it in the browser, a small loader unpacks them and inserts them in a fixed order. Office and media libraries load only when an export needs them.</li>
<li>A Content Security Policy allows only the loader and the unpacked parts (SHA-256 hashes). Network access, third-party scripts, frames and forms are blocked. The studio sends no data.</li>
<li>When you save, the studio writes the program and the project state together into the file. The unpacked parts are removed again in the process.</li>
</ul>
<h3>Core and edition</h3>
<p>§SATZNAME§ consists of the <b>Vizfoo</b> core (functionality, MIT license, no branding) and an <b>edition</b> that supplies the name, logo, designs, fonts, icons and interface colors. The build combines both into one file. New modules and features are created only in the core, so they apply to every edition. The edition of this manual is in the <code>''' + E(_ed_ordner) + '''</code> folder.</p>
<h3>Build and test</h3>
<div class="tab"><table><thead><tr><th>Command (in the <code>vizfoo/source</code> folder)</th><th>Effect</th></tr></thead><tbody>
<tr><td><code>''' + E(_ed_build) + '''</code></td><td>Builds <code>''' + _datei + '''</code> without internet access from <code>src</code>, <code>assets</code>, the library copy in <code>vendor</code> and the edition. Without esbuild, the project's own code stays unminified and works the same.</td></tr>
<tr><td><code>npm ci</code>, then <code>npx playwright install chromium</code></td><td>One time only: libraries, esbuild and Playwright for tests, images and the manual</td></tr>
<tr><td><code>''' + E(_ed_test) + '''</code></td><td>47 checks in a few minutes: loading, all modules in all designs and in English, image comparison against reference images, text overflow, all exports with file signature, PowerPoint click sequence, recipient HTML under the security policy, saving and reloading, p&c import with 73 test responses, language switch, Excel import. Report in <code>tests/bericht.json</code>.</td></tr>
<tr><td>the same with <code>--schnell</code></td><td>Without video, GIF and image comparison</td></tr>
<tr><td>the same with <code>--referenz</code></td><td>Recreates the reference images after intended design changes</td></tr>
</tbody></table></div>
<h3>Generate the manual and quick guide</h3>
<p>This manual is generated from the core. That way, text and images stay in step with the app.</p>
<ol>
<li>Build the app (see above).</li>
<li>Capture the images: in the <code>vizfoo/source</code> folder, run <code>''' + E(ed('bilder', 'node ../manual/bilder.js')) + '''</code>. The images go into the edition's <code>manual/images</code> folder.</li>
<li>Generate the manual: in the <code>vizfoo/handbuch</code> folder, run <code>''' + E(ed('generator', 'python3 handbuch.py')) + '''</code> (requires Pillow). This creates <code>§HANDBUCH§</code> and <code>§ANLEITUNG§</code> next to the app.</li>
</ol>
<p>The chapters are in <code>vizfoo/manual/chapters/*.py</code>. Edition-specific content (description of the designs, custom rules, colors of the manual) is in the edition's <code>manual/manual.json</code>. <code>--pruefen</code> reports missing images, unknown links and em dashes without writing anything.</p>
<h3>Distribution</h3>
<ul>
<li>Distribute <code>''' + _datei + '''</code>, this manual and the quick guide, ideally in the same folder: the quick guide in the app links to both files.</li>
<li>For an organization, a studio file with its own building blocks and its own design makes a good shared starting point.</li>
<li>The app itself generates the instructions and the module catalog for p&c (“p&c” dialog, “Set up p&c” tab), in German and English.</li>
<li>Users move to new versions with “Import from another studio file” (see <a href="#projekt">Project and saving</a>).</li>
</ul>
''')
