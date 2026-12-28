# Draws every picture of the film: the kitchen, then all other scenes.
import sys, runpy, os
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
K = "none chairs1 chairs2 chairs3 chairs4 chairs table bowl mug vase rug cupboards stove kettle radio plates jars hood tiles fridge dresser walls lamp cat floor all plant1 plant2 plant3".split()
sys.argv = ["kitchen.py"] + K; runpy.run_path(os.path.join(here, "kitchen.py"), run_name="__main__")
sys.argv = ["scenes.py", "all"]; runpy.run_path(os.path.join(here, "scenes.py"), run_name="__main__")
