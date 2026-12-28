# Which would strangers stop for

Your file holds scripts for short vertical videos, in groups, one for each product. Rank each group by one thing: how many strangers would stop, watch and then type something. Not by how well they are written.
What we know from 80 real pairs (a hit and a weak video by the same person, days apart), where judges like you were right in about seven of ten:
- Neater writing, a cleverer plot or a tidier ending did not separate hits from the rest. Neither did length.
- A petty, exact demand by somebody who feels entitled beat a vaguer quarrel. A cruel or quotable line said to somebody's face beat explaining.
- An everyday thing gone absurd beat anything that sounded like promotion.
For each script imagine four different strangers scrolling, and the comment each would type, if any: a verdict, a line quoted back, a story of their own. Silence counts against it. Also be suspicious of a script that you admire.

Write JSON to your output file: `{"group": {"order": [best first, all of them], "comments": {"4": "the most likely top comment", ... for the best two}, "sure": 0 to 100 that the first beats the last}}`.
Read only this file and yours. Reply "done".
