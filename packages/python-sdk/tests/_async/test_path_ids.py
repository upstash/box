import httpx
import pytest
import respx
from helpers import TEST_API_KEY, TEST_BASE_URL, make_async_box

from upstash_box import AsyncBox, BoxError
from upstash_box._async.client import AsyncRun


@respx.mock
async def test_schedule_ids_rejected_before_request():
    box = await make_async_box(respx.mock)
    try:
        for value in (
            "",
            " ",
            ".",
            "..",
            "a/b",
            "a\\b",
            "a?b",
            "a#b",
            "a%b",
            "%2e",
            "a\nb",
            "a\x00b",
            "a\x7fb",
            "x ",
        ):
            for operation in (
                box.schedule.get,
                box.schedule.update,
                box.schedule.pause,
                box.schedule.resume,
                box.schedule.delete,
            ):
                with pytest.raises(BoxError, match="Invalid resource ID"):
                    await operation(value)
        assert respx.calls.call_count == 1  # Initial box lookup only.
    finally:
        await box.aclose()


@respx.mock
async def test_other_path_ids_rejected_before_request():
    box = await make_async_box(respx.mock)
    try:
        for lookup in (AsyncBox.get, AsyncBox.get_by_name):
            with pytest.raises(BoxError, match="Invalid resource ID"):
                await lookup("a/b", api_key=TEST_API_KEY, base_url=TEST_BASE_URL)
        for operation in (
            box.delete_snapshot,
            box.browser.recordings.get,
            box.browser.recordings.download,
        ):
            with pytest.raises(BoxError, match="Invalid resource ID"):
                await operation("a/b")
        with pytest.raises(BoxError, match="Invalid resource ID"):
            box.browser.get_tab("a/b")
        with pytest.raises(BoxError, match="Invalid resource ID"):
            await AsyncRun(box, "command", "a/b").cancel()
        with pytest.raises(BoxError, match="Invalid resource ID"):
            await box.skills.remove("owner/../skill")
        with pytest.raises(BoxError, match="Invalid resource ID"):
            await box.delete_public_url("..")  # type: ignore[arg-type]
        assert respx.calls.call_count == 1
    finally:
        await box.aclose()


@respx.mock
async def test_invalid_box_id_rejected_before_polling_or_returning_handle():
    data = {"id": "a/b"}
    respx.get(f"{TEST_BASE_URL}/v2/box/test").mock(return_value=httpx.Response(200, json=data))
    respx.post(f"{TEST_BASE_URL}/v2/box").mock(
        return_value=httpx.Response(200, json={**data, "status": "creating"})
    )
    with pytest.raises(BoxError, match="Invalid resource ID"):
        await AsyncBox.get("test", api_key=TEST_API_KEY, base_url=TEST_BASE_URL)
    with pytest.raises(BoxError, match="Invalid resource ID"):
        await AsyncBox.create(api_key=TEST_API_KEY, base_url=TEST_BASE_URL)
    assert respx.calls.call_count == 2
