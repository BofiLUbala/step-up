#!/usr/bin/env python
import os
import sys


def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    # Outils de développement (runserver, tests, seed_demo) : DEBUG actif sauf indication contraire.
    # Le déploiement passe par config/wsgi.py, où DEBUG reste désactivé par défaut.
    os.environ.setdefault("DJANGO_DEBUG", "true")
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
