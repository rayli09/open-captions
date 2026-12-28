# Draws every picture of the film: python main.py (OUT, WIDE and SPP set outside).
import sys, runpy, os
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); sys.argv = ["draw.py", "all"]; runpy.run_path(os.path.join(here, "draw.py"), run_name="__main__")
