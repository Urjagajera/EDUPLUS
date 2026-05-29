from sqlalchemy.orm import declarative_base

Base = declarative_base()

# Import all models here so that Alembic's autogenerate can discover them.
# This file is the single source of truth for metadata.
# noqa imports — side-effect only (registers models on Base.metadata)
import app.models.user  # noqa: F401, E402
import app.models.session  # noqa: F401, E402
import app.models.telemetry  # noqa: F401, E402
import app.models.assessment  # noqa: F401, E402
import app.models.learning_profile  # noqa: F401, E402
