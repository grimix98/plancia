"""Plancia: pannello a pagina intera che si costruisce da solo dalle aree di Home Assistant."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import (
    CONF_ADMIN_ONLY,
    CONF_ICON,
    CONF_TITLE,
    DEFAULT_ADMIN_ONLY,
    DEFAULT_ICON,
    DEFAULT_TITLE,
    DOMAIN,
    PANEL_ELEMENT,
    PANEL_PATH,
    STATIC_URL,
    VERSION,
)

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Registra i file del pannello e la voce nella barra laterale."""
    domain_data = hass.data.setdefault(DOMAIN, {})

    # I percorsi statici si possono registrare una sola volta per avvio.
    if not domain_data.get("static_registered"):
        frontend_dir = Path(__file__).parent / "frontend"
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(frontend_dir), False)]
        )
        domain_data["static_registered"] = True

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name=PANEL_ELEMENT,
        module_url=f"{STATIC_URL}/plancia-panel.js?v={VERSION}",
        sidebar_title=entry.options.get(CONF_TITLE, DEFAULT_TITLE),
        sidebar_icon=entry.options.get(CONF_ICON, DEFAULT_ICON),
        require_admin=entry.options.get(CONF_ADMIN_ONLY, DEFAULT_ADMIN_ONLY),
        config={},
        embed_iframe=False,
    )

    entry.async_on_unload(entry.add_update_listener(_async_reload_on_options))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Toglie la voce dalla barra laterale."""
    frontend.async_remove_panel(hass, PANEL_PATH)
    return True


async def _async_reload_on_options(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Ricarica quando cambiano nome, icona o accesso."""
    await hass.config_entries.async_reload(entry.entry_id)
