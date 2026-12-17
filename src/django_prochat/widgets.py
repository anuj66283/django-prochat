import json
import logging

from django import forms

logger = logging.getLogger(__name__)


class ProchatWidget(forms.Textarea):
    template_name = "django_prochat/widget.html"

    class Media:
        js = ("django_prochat/js/prochat.js",)
        css = {"all": ("django_prochat/css/prochat.css",)}

    def __init__(
        self,
        attrs=None,
        *,
        key="json",
        fallback=None,
        fallback_keys=(),
        fallback_kwargs=None,
    ):
        super().__init__(attrs)
        if isinstance(fallback_keys, str):
            fallback_keys = (fallback_keys,)
        self.key = key
        self.fallback = fallback
        self.fallback_keys = tuple(fallback_keys)
        self.fallback_kwargs = dict(fallback_kwargs or {})

    def get_context(self, name, value, attrs):
        context = super().get_context(name, value, attrs)
        raw = context["widget"]["value"]
        context["widget"]["payload"] = {
            "raw": raw,
            "key": self.key,
            **self._preview(raw),
        }
        return context

    def _preview(self, raw):
        try:
            data = json.loads(raw)
            if isinstance(data, str):
                data = json.loads(data)
        except (TypeError, ValueError):
            return {"screen": None, "error": None}

        if not isinstance(data, dict):
            return {"screen": None, "error": None}

        try:
            screen = data.get(self.key)
            if not screen and self.fallback:
                values = [data.get(k) for k in self.fallback_keys]
                if not values or any(v not in (None, "") for v in values):
                    screen = self.fallback(*values, **self.fallback_kwargs)
            return {"screen": self._to_screen_string(screen), "error": None}
        except Exception as exc:
            logger.exception("ProchatWidget could not build the preview")
            return {"screen": None, "error": f"{type(exc).__name__}: {exc}"}

    @staticmethod
    def _to_screen_string(screen):
        if not screen:
            return None
        if isinstance(screen, str):
            return screen
        items = screen if isinstance(screen, (list, tuple)) else [screen]
        return ",".join(i if isinstance(i, str) else json.dumps(i) for i in items)
