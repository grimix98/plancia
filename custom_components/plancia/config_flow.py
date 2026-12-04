"""Configurazione di Plancia da interfaccia grafica."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_ADMIN_ONLY,
    CONF_ICON,
    CONF_TITLE,
    DEFAULT_ADMIN_ONLY,
    DEFAULT_ICON,
    DEFAULT_TITLE,
    DOMAIN,
)


def _schema(defaults: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(
                CONF_TITLE, default=defaults.get(CONF_TITLE, DEFAULT_TITLE)
            ): selector.TextSelector(),
            vol.Required(
                CONF_ICON, default=defaults.get(CONF_ICON, DEFAULT_ICON)
            ): selector.IconSelector(),
            vol.Required(
                CONF_ADMIN_ONLY,
                default=defaults.get(CONF_ADMIN_ONLY, DEFAULT_ADMIN_ONLY),
            ): selector.BooleanSelector(),
        }
    )


class PlanciaConfigFlow(ConfigFlow, domain=DOMAIN):
    """Un solo passaggio: nome, icona e accesso."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        if user_input is not None:
            return self.async_create_entry(
                title=user_input[CONF_TITLE], data={}, options=user_input
            )
        return self.async_show_form(step_id="user", data_schema=_schema({}))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry) -> OptionsFlow:
        return PlanciaOptionsFlow()


class PlanciaOptionsFlow(OptionsFlow):
    """Modifica nome, icona e accesso dopo l'installazione."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        return self.async_show_form(
            step_id="init", data_schema=_schema(dict(self.config_entry.options))
        )
