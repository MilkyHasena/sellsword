# Where things are. S is the folder of the script being run: each workshop's scripts read and write S/out.
import os,sys
TOOLS=os.path.dirname(os.path.abspath(__file__)).replace(os.sep,'/'); REPO=os.path.dirname(os.path.dirname(TOOLS))
S=os.path.dirname(os.path.abspath(sys.argv[0])).replace(os.sep,'/')
