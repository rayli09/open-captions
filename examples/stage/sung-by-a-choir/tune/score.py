"""What the choir sings: beat, who, words, notes (pitch, beats), chord under each note, loudness."""
D,G,A,Bm,Dm,Bb,E7,Em=(2,6,9),(7,11,2),(9,1,4),(11,2,6),(2,5,9),(10,2,5),(4,8,11),(4,7,11)
h=lambda a,b,c,d:[(a,1),(b,1),(c,1),(d,.95)]
L=[
("ask",0,"george","What did everybody ask us?",[(57,1),(59,.5),(62,1),(59,.5),(57,1),(54,1),(57,1),(62,1.9)],None,.95),
("year",8,"choir","in twenty twenty six?",[(66,.5),(69,1),(66,.5),(71,1),(69,.5),(74,2.3)],[D,D,D,G,D,D],1),
("h1",16,"choir","Most asked question?",h(69,71,74,71),[D,G,D,G],.9),
("q3",20,"michael","Where's my order?",[(54,1),(57,1),(59,1),(57,.9)],None,1),
("q2",24,"heart","Where is it now?",[(66,1),(69,1),(71,1),(74,.95)],None,1),
("q1",28,"child","And now?",[(74,1),(81,2.5)],None,1),
("many",32,"choir","Thirty eight thousand of them.",[(69,.5),(69,.5),(74,1),(74,.5),(71,.5),(69,.5),(74,.45)],[D,D,G,G,G,D,D],1),
("all",36,"choir","All answered!",[(76,1.5),(78,1),(74,1.3)],[A,A,D],1),
("h2",40,"choir","Longest message?",h(69,71,74,71),[D,G,D,G],.9),
("four",44,"onyx","Four pages.",[(50,1.5),(47,1),(45,1.3)],None,1),
("spoon",48,"onyx","About a spoon.",[(50,.5),(47,1),(45,.5),(38,1.7)],None,1.1),
("h3",52,"women","Busiest hour?",[(66,1),(69,1),(66,1.9)],[Bm,D,Bm],.6),
("three",56,"isabella","Three A M.",[(71,1),(69,1),(66,1.9)],None,.75),
("bed",60,"women","Go to bed, Linda.",[(69,.5),(66,.5),(67,1),(64,1),(62,.95)],[D,D,G,A,D],.62),
("h4",64,"choir","Loudest message?",h(69,73,76,73),[A,A,A,A],1),
("where",68,"choir","Where! is! my! kettle!",[(74,.6),(74,.6),(74,.6),(77,.5),(74,.45)],[Dm,Dm,Dm,Bb,Dm],1.1),
("kettle",72,"choir","Kettle!",[(77,1),(81,2.2)],[Bb,A],1.15),
("h5",76,"women","Nicest message?",h(66,67,69,66),[Bm,G,D,Bm],.5),
("thank",80,"gerald","Thank you.",[(57,1),(50,1.9)],None,.9),
("who",84,"all-soft","Gerald?",[(64,1),(69,1.8)],[A,A],.6),
("t1",88,"choir","Thank you, Gerald!",[(74,1.5),(69,.5),(71,1),(69,.9)],[D,D,G,D],1.1),
("t2",92,"choir","Thank you, Gerald!",[(74,1.5),(69,.5),(71,1),(69,.9)],[D,D,G,D],1.1),
("t3",96,"choir","Thank you, Gerald!",[(74,.5),(74,.5),(74,.5),(69,.45)],[D,D,D,D],1.05),
("t4",98,"choir","Thank you, Gerald!",[(76,.5),(76,.5),(76,.5),(73,.45)],[A,A,A,A],1.05),
("t5",100,"choir","Thank you, Gerald!",[(74,.5),(76,.5),(78,1.8),(76,1.1)],[D,A,D,A],1.15),
("every",104,"choir","Everybody gets an answer.",[(74,.5),(71,.5),(69,.5),(71,.5),(74,.5),(76,.5),(78,1),(74,1.8)],[D,G,D,G,D,A,A,D],1.05),
("ah",112,"choir","Ah, ah.",[(79,3.6),(78,4.6)],[G,D],.95),
("even",117,"gerald","Even Gerald.",[(57,.5),(57,.5),(62,1),(57,1.6)],None,1),
]
BEAT=.4; END=122
