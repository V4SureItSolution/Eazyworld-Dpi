from flask import Blueprint

main = Blueprint("main", __name__)

# Import route submodules to register all endpoints on the 'main' blueprint
from . import auth
from . import users
from . import master
from . import candidates
from . import equipments
from . import inspections
from . import evaluations
from . import renewals
from . import reports

