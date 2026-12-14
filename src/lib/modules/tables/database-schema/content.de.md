<script>
	import Lesson from './Lesson.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './snippets.ts';
</script>

Eine echte Datenbank steckt selten alles in eine einzige große Tabelle. Sie teilt die Daten auf mehrere
kleine Tabellen auf, eine pro Art von Ding: Autoren, Bücher, Kunden, Bestellungen. Diese Tabellen sind dann
miteinander verbunden. So steht der Name einer Autorin nur einmal in der Datenbank und nicht bei jedem Buch
von Neuem.

Zwei Arten von Spalten machen das möglich:

- Ein **Primärschlüssel** (PK, englisch _primary key_) macht jede Zeile eindeutig. Meistens ist es eine Spalte
  namens `id`: Kein Wert kommt zweimal vor, und die Spalte ist nie leer. Wenn du den Schlüssel kennst, zeigst du
  auf genau eine Zeile.
- Ein **Fremdschlüssel** (FK, englisch _foreign key_) ist eine Spalte, die den Primärschlüssel einer Zeile in einer
  anderen Tabelle enthält. Er ist ein Zeiger: `books.author_id` speichert die `id` einer Autorin oder eines Autors.

<Lesson />

Im Diagramm beginnt jeder Pfeil bei einem Fremdschlüssel und endet bei dem Primärschlüssel, auf den er zeigt.
Klicke auf `authors` und dann auf `books` und sieh dir an, welche Pfeile aufleuchten. Schau dir die Tabelle der
Bücher an: Das Buch „The Silent Shore“ enthält nicht den Namen seiner Autorin, sondern nur die Zahl `1`. Um den
Namen zu finden, folgst du dem Zeiger zur Zeile mit `id = 1` in `authors`. Das machen wir jetzt von Hand:

<SqlPanel snippet={examples.author} />

Die Antwort ist Mara Quill. Jetzt in die andere Richtung: Welche Bücher zeigen auf Autorin 1?

<SqlPanel snippet={examples.booksOfAuthor} />

Zwei Bücher, nämlich die mit den ids 1 und 4. Dafür brauchten wir zwei getrennte Abfragen. In Kapitel 7 lernst du
den **JOIN** kennen, der dem Zeiger für dich folgt und dir Autorin und Buch in einem einzigen Ergebnis liefert.

<TryThis>

- Wähle im Diagramm `orders`. Welche Spalte ist der Fremdschlüssel, und auf welche Tabelle zeigt er?
- Wähle `order_items`. Die Tabelle hat zwei Fremdschlüssel und einen Primärschlüssel aus zwei Spalten. Was sagt
  das wohl darüber aus, was eine Zeile dort bedeutet?
- Suche Autor 4 mit `WHERE id = 4` und finde dann die Bücher von Autor 4.
- Autor 8 (Rui Costa) hat keine Bücher. Mit welcher Abfrage siehst du das? Was kommt zurück?

</TryThis>

Schlüssel sind mehr als Beschriftungen: Die Datenbank erzwingt sie. Versuche, ein Buch einzufügen, dessen
`author_id` auf eine Autorin zeigt, die es nicht gibt. Die Datenbank weigert sich:

<SqlPanel snippet={examples.ghost} />

Dasselbe passiert, wenn du einen Primärschlüssel noch einmal verwendest, der schon vergeben ist:

<SqlPanel snippet={examples.duplicate} />

Deshalb kannst du dich auf einen Fremdschlüssel immer verlassen: Er zeigt nie ins Leere. Die Regel gilt auch in
die andere Richtung: Du kannst keine Autorin löschen, solange noch Bücher auf sie zeigen.

**Dialekt-Hinweis:** PostgreSQL, SQLite und MySQL kennen alle Primär- und Fremdschlüssel, aber die Fehlermeldungen
sind anders formuliert („violates foreign key constraint“ in PostgreSQL, „FOREIGN KEY constraint failed“ in
SQLite). Bei einem normalen SQLite ist die Prüfung von Fremdschlüsseln standardmäßig ausgeschaltet und muss pro
Verbindung eingeschaltet werden. In dieser App ist sie schon an.

**Fazit:** Ein Primärschlüssel identifiziert eine Zeile; ein Fremdschlüssel speichert den Primärschlüssel einer
Zeile in einer anderen Tabelle, und so sind Tabellen miteinander verbunden.
