# Django Prochat

A small package to render response of [Prochat](https://prochat.dev) in Django admin panel.

## How to use?

1. Add this app to your list of installed apps.
2. in `admin.py`
```
from .models import YourModel
from django_prochat.widgets import ProchatWidget

from django import forms
from django.contrib import admin

class YourModelAdminForm(forms.ModelForm):
    class Meta:
        model = YourModel
        fields = "__all__"
        widgets = {
            "field_storing_prochat_response": ProchatWidget(),
        }

@admin.register(YourModel)
class YourModelAdmin(admin.ModelAdmin):
    form = YourModelAdminForm

```
**Note:** Field storing prochat response should be a `JsonField`. By default the widget renders the `json` key.

### Options

All are optional.

```python
def from_text(text, title):
    return build_screen(title, text)


ProchatWidget(
    key="prochat_message",  # key to render, default "json"
    fallback=from_text,  # called if the key is missing or empty
    fallback_keys=[
        "text"
    ],  # stored values, passed positionally in this order (None if absent)
    fallback_kwargs={"title": "Bot"},  # your own keyword arguments
)
```

The preview is hidden when there is nothing to show, including when none of the `fallback_keys` has a value. Invalid JSON hides both the viewer and the preview.

The fallback only affects the preview; nothing is saved. It runs only when the stored data is a JSON object.

3. Run `python manage.py collectstatic` then start the server.

## Sample
![sample](image.png)

## TODO
- [ ] Improve the UI
- [ ] Add live preview
- [ ] Parse the raw response and display in human readable format
- [ ] Let user decide how they want to store the prochat response   