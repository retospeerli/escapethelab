// Compact blue information controls at the existing experiment locations.
// They explain the model; reading them is not a completion condition.
import {installInfoButton} from './model-common.js?v=5.83';
export function installExperimentInfo(engine,number){
 const button=(p,title,body,vertical=false,yaw=0)=>installInfoButton(engine,...p,title,body,{vertical,yaw});
 const ray=(p,title,body)=>button(p,'Strahlenmodell · '+title,body);
 const wave=(p,title,body)=>button(p,'Wellenmodell · '+title,body);
 const quantum=(p,title,body)=>button(p,'Quantenmodell · '+title,body);
 switch(number){
 case 0: ray([1.46,.8,.55],'Tischlampe','Licht breitet sich geradlinig aus. Schalte die Lampe ein und beobachte, welche Flächen beleuchtet werden und wo der Würfel einen Schatten wirft.');break;
 case 1:
  ray([-5.85,.8,-6.49],'Schattenziffern A','Die Lampe ist die Lichtquelle, die Metallkörper blockieren Strahlen, der Schirm zeigt ihren Schatten. Verändere die Lage und Ausrichtung, bis die Schattenziffern lesbar werden.');
  ray([-6.49,.8,-3.16],'Schattenziffern B','Ein Schatten entsteht hinter einem undurchsichtigen Körper. Die räumliche Drehung verändert die Silhouette auf dem Schirm.');
  ray([6.49,.8,-3.16],'Schattenkörper C','Die Lichtquelle sendet Strahlen aus. Der undurchsichtige Metallkörper stoppt einen Teil; der Schirm zeigt gleichzeitig helle und dunkle Bereiche.');
  ray([-7.30,.8,6.55],'Fettfleck-Fotometer','Vergleiche die Beleuchtungsstärke zweier Lichtquellen. Bei gleichem Lichtschein auf beiden Papierseiten verschwindet der Fettfleck. Die Beleuchtungsstärke nimmt bei grösserem Abstand ab.');break;
 case 2:
  ray([-6.38,.8,-7.07],'Kern- und Halbschatten','Zwei Lichtquellen beleuchten den Schirm. Wo beide verdeckt sind, entsteht Kernschatten; wo nur eine verdeckt ist, Halbschatten. Ordne die Schilder den tatsächlichen Bereichen zu.');
  ray([-1.97,.8,.69],'Schattenstadt','Die Randstrahlen vom Licht zur Körperkante bestimmen die Form und Grösse des Schattens. Verschiebe die Körper und prüfe ihre Schattenbilder.');
  ray([-5.70,.8,1.75],'Schatten-Prüfstand','Vergleiche Schatten verschiedener Körper. Derselbe Körper kann je nach Blickrichtung, Position und Beleuchtung unterschiedliche Schatten erzeugen.');
  ray([5.70,.8,1.75],'Schatten-Prüfstand','Untersuche den Zusammenhang zwischen Körperform und Schattenbild, bevor du die Körper für die Schattenstadt auswählst.');break;
 case 3:
  button([6.98,1.55,-4.85],'Strahlenmodell · Erde, Sonne und Jahreszeiten','Die Sonne beleuchtet jeweils eine Hälfte der Erde. Die geneigte Erdachse und der Umlauf um die Sonne verändern den Einfallswinkel und die Tageslänge. Dadurch entstehen Jahreszeiten, nicht durch den Abstand zur Sonne.',true,-Math.PI/2);
  ray([2.74,.8,6.38],'Mondphasen','Die Sonne beleuchtet stets die ihr zugewandte Mondhälfte. Von der Erde aus sehen wir je nach Mondposition unterschiedliche Anteile der beleuchteten Hälfte.');
  ray([6.65-.20,.8,-3.64],'Jahreszeiten und Sonnenstand','Steilerer Lichteinfall verteilt dieselbe Lichtmenge auf eine kleinere Fläche. Vergleiche die Beleuchtung bei verschiedenen Jahreszeiten.');
  ray([-6.45,.8,1.80],'Tag und Nacht','Durch die Erdrotation gelangen Orte in die beleuchtete und dann in die unbeleuchtete Erdhälfte.');
  ray([-4.55,.8,6.38],'Sonne, Erde und Mond','Bei einer Finsternis geraten Sonne, Erde und Mond annähernd in eine Linie. Der Schatten eines Körpers trifft den anderen.');break;
 case 4:
  wave([-6.58,.8,-5.86],'Prisma','Bei der Brechung ändert sich die Ausbreitungsrichtung. Die Brechzahl hängt von der Wellenlänge ab. Daher fächert ein Prisma weisses Licht in Spektralfarben auf.');
  wave([-7.47,.8,-2.34],'Farbfilter','Ein Filter lässt bestimmte Wellenlängen passieren und absorbiert andere. Vergleiche die dargestellten Spektren.');
  wave([7.24,.8,-3.30],'Absorption und Reflexion','Matte Körper reflektieren bestimmte Lichtanteile und absorbieren die übrigen. Beleuchte jeden Körper mit Rot, Grün und Blau, um seine Farbe zu ermitteln.');
  wave([5.23,.8,-5.20],'Additive Farbmischung','Rot, Grün und Blau können sich zu weiteren Lichtfarben überlagern. Die relative Intensität der drei Farbkanäle bestimmt die wahrgenommene Farbe.');
  wave([-7.41,.8,-.98],'Komplementärfarben','Zwei additive Komplementärfarben ergeben bei geeigneter Intensität Weiss. Ergänze die fehlenden Rot-, Grün- und Blauanteile.');break;
 case 5:
  ray([-7.12,.8,4.70],'Sammellinse','Eine Sammellinse bricht parallel einfallende Lichtstrahlen zum Brennpunkt. Miss die Brennweite zwischen Linsenmitte und Brennpunkt.');
  ray([3.34,.8,3.10],'Reflexionsgesetz','Einfallswinkel und Reflexionswinkel sind gleich, jeweils vom Lot auf die Spiegelfläche gemessen. Richte den reflektierten Laser auf den Sensor aus.');
  ray([.65,.8,1.29],'Spiegellabyrinth','Ein Lichtstrahl folgt der geometrischen Reflexion an jedem Spiegel. Hindernisse stoppen den Strahl. Führe alle drei Laser zu ihren Sensoren.');
  ray([-2.21,.8,-3.80],'Lichtbrechung und Totalreflexion','An der Grenze zwischen Luft und Wasser ändert das Licht seine Richtung. Beim Übergang von Wasser zu Luft kann oberhalb des Grenzwinkels von ungefähr 48,6° Totalreflexion entstehen.');break;
 case 6:
  button([1.45,1.18,-2.52],'Strahlenmodell · Camera obscura','Licht von jedem Objektpunkt breitet sich geradlinig aus. Nur ein schmales Bündel gelangt durchs Loch. Die Strahlen kreuzen sich; deshalb entsteht ein umgekehrtes, spiegelverkehrtes Bild mit grosser Schärfentiefe.',true,Math.PI/2);
  ray([-.70,.8,5.05],'Lochkamera','Durch die kleine Öffnung entsteht eine Projektion des Motivs auf dem Fotopapier. Bei der Belichtung wirken Lichtquanten auf die lichtempfindliche Schicht.');
  quantum([-6.51,.8,-3.63],'Dunkelkammer','Lichtquanten lösen in der lichtempfindlichen Schicht eine chemische Veränderung aus. Das passende Rotlicht erlaubt die Arbeit mit dem dafür geeigneten Schwarzweiss-Fotopapier.');
  quantum([-4.20,.8,-7.02],'Entwicklung','Der Entwickler macht das latente Bild sichtbar, das Stoppbad beendet die Entwicklung und der Fixierer entfernt verbliebene lichtempfindliche Bestandteile. Das Wasserbad wäscht Rückstände aus.');
  quantum([-6.95,.8,2.90],'Fotobäder mischen','Nur mit dem richtigen Mischverhältnis und der richtigen Gesamtmenge funktionieren die Fotobäder wie vorgesehen. Messe Konzentrat und Wasser in Zentilitern ab.');break;
 case 7:
  button([-.50,.65,6.22],'Quantenmodell · Biolumineszenz bei Quallen','Biolumineszente Organismen erzeugen Licht durch chemische Reaktionen. Dabei gehen Moleküle in einen energiereicheren Zustand über und geben Lichtquanten ab.',true,Math.PI);
  button([-6.40,.65,-1.80],'Quantenmodell · Leuchtpilze','Biolumineszente Pilze besitzen eine chemische Lichtreaktion. Sie brauchen keine UV-Lampe, um zu leuchten.',true,Math.PI/2);
  button([6.83,.65,-7.07],'Quantenmodell · Fluoreszenz','Ein Stoff nimmt UV-Licht auf und sendet sofort Licht geringerer Energie aus. Beim fluoreszierenden Skorpion endet das Leuchten, sobald die UV-Anregung ausgeschaltet wird.',true,-Math.PI/2);
  button([6.83,.65,-.39],'Quantenmodell · Glühwürmchen','Glühwürmchen erzeugen sichtbares Licht mit einer chemischen Reaktion. Der Vorgang ist Biolumineszenz, nicht Fluoreszenz.',true,-Math.PI/2);
  wave([-3.82,.8,-2.15],'Pflanzenlicht','Pflanzen absorbieren aus dem Lichtspektrum besonders wirksam rote und blaue Anteile. Grünes Licht wird stärker reflektiert; deshalb erscheinen Blätter häufig grün.');
  quantum([3.81,.8,-2.15],'Phosphoreszenz','Das Glow-in-the-Dark-Material speichert einen Teil der aufgenommenen Energie. Danach gibt es diese verzögert als Lichtquanten ab. Kurzwelliges Licht besitzt mehr Energie pro Photon.');break;
 }
}
