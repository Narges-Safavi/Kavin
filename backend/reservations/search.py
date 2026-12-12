"""Safe, portable Persian matching for the small public space catalog.

Build regex patterns ourselves from literal input. No user-provided regex is
executed. Database filtering works on existing rows and fixture data as well as
new spaces, without requiring a second normalized copy of the catalog.
"""
import re
import unicodedata

from django.db.models import Q

LETTER_GROUPS = ("اآأإٱ", "یيىئ", "کك", "هۀة")
DIGIT_GROUPS = tuple("".join(items) for items in zip("0123456789", "۰۱۲۳۴۵۶۷۸۹", "٠١٢٣٤٥٦٧٨٩"))
GROUPS = LETTER_GROUPS + DIGIT_GROUPS
CANONICAL = str.maketrans({letter: group[0] for group in GROUPS for letter in group})
IGNORABLE = "[\u064b-\u065f\u0670\u0640\u200c\u200d]*"


def search_words(value):
    value = unicodedata.normalize("NFKC", value).translate(CANONICAL)
    value = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", value)
    value = value.replace("\u200c", "").replace("\u200d", "")
    return value.split()


def word_pattern(word):
    parts = []
    for letter in word:
        group = next((group for group in GROUPS if letter in group), None)
        parts.append("[" + group + "]" if group else re.escape(letter))
    return IGNORABLE.join(parts)


def filter_spaces(queryset, query):
    for word in search_words(query):
        pattern = word_pattern(word)
        queryset = queryset.filter(
            Q(name__iregex=pattern) | Q(description__iregex=pattern) | Q(location__iregex=pattern)
        )
    return queryset
