import json
import logging
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, Iterable, Optional, Tuple

from flask import Flask, jsonify, request, send_from_directory
from urllib import error, request as urlrequest
from werkzeug.utils import secure_filename


BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
FRONTEND_DIR = BASE_DIR / "frontend"
BIO_IMAGES_DIR = BASE_DIR / "Bio_Images"
USERS_FILE = BASE_DIR / "users.json"

ENROLL_TEMPLATE = BASE_DIR / "Enroll_All.json"
IDENTIFICATION_TEMPLATE = BASE_DIR / "Identification_All.json"
ID_TO_BIO_TEMPLATE = BASE_DIR / "ID_TO_BIO_All.json"
VERIFICATION_TEMPLATE = BASE_DIR / "Verification_All.json"

ABIS_PROCESS_URL = (
    "http://103.38.173.74:8080/T5CloudService/1.0/processRequest"
)
ABIS_VERIFY_URL = "http://103.38.173.74:8080/T5CloudService/1.0/verify"

# Mapping tables between template positions and image folders
FINGER_FILES_ENROLL: Dict[str, str] = {
    "1": "Finger/pos_1_Right_Thumb",
    "2": "Finger/pos_2_Right_Index",
    "3": "Finger/pos_3_Right_Middle",
    "4": "Finger/pos_4_Right_RIng",
    "5": "Finger/pos_5_Right_Little",
    "6": "Finger/pos_6_Left_Thumb",
    "7": "Finger/pos_7_Left_Index",
    "8": "Finger/pos_8_Left_Middle",
    "9": "Finger/pos_9_Left_Ring",
    "10": "Finger/pos_10_Left_Little",
}

IRIS_FILES_ENROLL: Dict[str, str] = {
    "1": "Iris/pos_1_Left_Eye",
    "2": "Iris/pos_2_Right_Eye",
}

FACE_FILES_ENROLL: Dict[str, str] = {
    "F": "Face/F",
}

# For verification we only need positions 1 and 2 for finger/iris.
FINGER_FILES_VERIF: Dict[str, str] = {
    "1": "Finger/pos_1_Right_Thumb",
    "2": "Finger/pos_2_Right_Index",
}

IRIS_FILES_VERIF: Dict[str, str] = {
    "1": "Iris/pos_1_Left_Eye",
    "2": "Iris/pos_2_Right_Eye",
}

IMAGE_PATTERNS = ("*.jpg", "*.jpeg", "*.png", "*.bmp", "*.jp2", "*.tif", "*.tiff")

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")


def random_like(value: Any) -> str:
    """Generate a random string that roughly mirrors the original format."""
    import random
    import string

    if isinstance(value, int):
        digits = max(len(str(abs(value))), 6)
        lower = 10 ** (digits - 1)
        upper = (10**digits) - 1
        return str(random.randint(lower, upper))

    if isinstance(value, str) and value:
        if value.isdigit():
            return "".join(random.choices(string.digits, k=len(value)))
        if value.isalnum():
            alphabet = string.ascii_letters + string.digits
            return "".join(random.choices(alphabet, k=len(value)))
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=16))


def resize_image_if_needed(image_path: Path, max_width: int = 2560, max_height: int = 1440) -> Optional[bytes]:
    """
    Resize image using ImageMagick if it exceeds max dimensions.
    Returns resized image bytes, or original if resize fails.
    Uses 2560x1440 (2K) to preserve face details for ABIS detection.
    """
    try:
        # Use ImageMagick to resize the image
        # The geometry parameter ensures the image fits within max_width x max_height while preserving aspect ratio
        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp_file:
            tmp_path = tmp_file.name

        # ImageMagick resize command with proper density and strip metadata
        # "-density 72" sets proper DPI, "-strip" removes EXIF metadata that might confuse ABIS
        result = subprocess.run(
            [
                'convert', str(image_path),
                '-resize', f'{max_width}x{max_height}>',
                '-density', '72',
                '-units', 'PixelsPerInch',
                '-strip',
                '-quality', '92',
                tmp_path
            ],
            capture_output=True,
            text=True,
            timeout=10
        )

        if result.returncode != 0:
            app.logger.error(f"ImageMagick resize failed: {result.stderr}")
            # Fall back to original image
            return image_path.read_bytes()

        # Read resized image
        resized_data = Path(tmp_path).read_bytes()

        # Clean up temp file
        try:
            Path(tmp_path).unlink()
        except:
            pass

        app.logger.info(
            f"Resized image {image_path.name} from {len(image_path.read_bytes())} to {len(resized_data)} bytes (max {max_width}x{max_height})"
        )
        return resized_data

    except Exception as e:
        app.logger.error(f"Error resizing image {image_path}: {e}")
        # Fall back to original image
        return image_path.read_bytes()


def read_image_as_base64(path: Path, resize_for_face: bool = False) -> Optional[str]:
    # If path is a directory, load the first image file inside and return it as base64.
    import base64

    if path.is_dir():
        candidates = []
        for pattern in IMAGE_PATTERNS:
            candidates.extend(sorted(path.glob(pattern)))
        if not candidates:
            app.logger.error("No image files found in %s.", path)
            return None
        path = candidates[0]

    try:
        if resize_for_face:
            # Resize face images to avoid ABIS OmniMatch SDK errors
            # Using 2K resolution (2560x1440) to preserve face details for detection
            raw = resize_image_if_needed(path, max_width=2560, max_height=1440)
        else:
            raw = path.read_bytes()
    except FileNotFoundError:
        app.logger.error("Missing image file: %s", path)
        return None

    payload = base64.b64encode(raw).decode("ascii")
    app.logger.debug(
        "Loaded image %s (%d bytes) as base64 (%d chars).",
        path.name,
        len(raw),
        len(payload),
    )
    return payload


def load_users() -> Dict[str, Any]:
    if USERS_FILE.exists():
        try:
            return json.loads(USERS_FILE.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return {"users": []}
    return {"users": []}


def save_users(data: Dict[str, Any]) -> None:
    USERS_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")


def profile_dir_name_from_user(user: Dict[str, Any]) -> str:
    """Build a safe directory name from the user's full name (or username)."""
    base = user.get("full_name") or user.get("username") or f"user_{user.get('id')}"
    name = (base or "").strip() or f"user_{user.get('id')}"
    # Remove characters invalid in Windows filenames: <>:"/\|?*
    sanitized = re.sub(r'[<>:"/\\|?*]+', "_", name)
    return sanitized


def get_user_and_base_dir(user_id: Optional[int]) -> Tuple[Optional[Dict[str, Any]], Path]:
    """
    Look up the user and return (user, base_dir) where base_dir points
    to Bio_Images/<profile>/ for that user. If user_id is None, returns
    (None, BIO_IMAGES_DIR).
    """
    if user_id is None:
        return None, BIO_IMAGES_DIR

    users_data = load_users()
    user = next((u for u in users_data.get("users", []) if u.get("id") == user_id), None)
    if not user:
        return None, BIO_IMAGES_DIR

    dir_name = profile_dir_name_from_user(user)
    return user, BIO_IMAGES_DIR / dir_name


def populate_section(
    section: Optional[Iterable[Dict[str, Any]]],
    mapping: Dict[str, str],
    base_dir: Path,
    section_name: str,
) -> None:
    if not section:
        app.logger.warning("Section '%s' not found or empty in template.", section_name)
        return

    # Determine if we need to resize images (for face images only)
    is_face_section = "face" in section_name.lower()

    for entry in section:
        pos = str(entry.get("pos"))
        filename = mapping.get(pos)
        if not filename:
            app.logger.debug(
                "No mapping available for %s pos=%s. Leaving existing data untouched.",
                section_name,
                pos,
            )
            continue

        data = read_image_as_base64(base_dir / filename, resize_for_face=is_face_section)
        if data is None:
            continue

        entry["data"] = data
        app.logger.info("Updated %s pos=%s using %s.", section_name, pos, filename)


def call_abis(url: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    body = json.dumps(payload).encode("utf-8")
    req = urlrequest.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urlrequest.urlopen(req, timeout=60) as resp:
            response_text = resp.read().decode("utf-8", errors="replace")
            app.logger.info("POST %s -> HTTP %s", url, getattr(resp, "status", "OK"))
    except error.HTTPError as exc:
        app.logger.error("POST %s failed: %s %s", url, exc.code, exc.reason)
        try:
            response_text = exc.read().decode("utf-8", errors="replace")
        except Exception:
            response_text = ""
    except error.URLError as exc:
        app.logger.error("POST %s failed: %s", url, exc.reason)
        return {"error": str(exc.reason), "errorCode": None}

    try:
        return json.loads(response_text)
    except json.JSONDecodeError:
        return {"raw": response_text}


def create_person_and_encounter(encounter_id: str, person_id: str, tenant_code: str = "DEFAULT") -> bool:
    """
    Create person and encounter records in the database before ABIS enrollment.
    This is required to satisfy foreign key constraints when ABIS saves biometrics.

    Returns True on success, False on failure.
    """
    try:
        # Call the PHP endpoint to create person and encounter records
        payload = {
            "encounterId": encounter_id,
            "personId": person_id,
            "tenantCode": tenant_code
        }

        body = json.dumps(payload).encode("utf-8")
        req = urlrequest.Request(
            "http://127.0.0.1:9001/create_encounter.php",
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urlrequest.urlopen(req, timeout=10) as resp:
            response_text = resp.read().decode("utf-8", errors="replace")
            result = json.loads(response_text)

            if result.get("success"):
                app.logger.info(f"Created person and encounter records: {person_id} / {encounter_id}")
                return True
            else:
                app.logger.error(f"Failed to create records: {result.get('error')}")
                return False

    except Exception as e:
        app.logger.error(f"Failed to create person/encounter records: {e}")
        return False


@app.route("/")
def index() -> Any:
    # Serve the modern voter registration frontend as the default UI.
    return app.send_static_file("index.html")


@app.post("/api/users")
def create_user() -> Any:
    """Create a simple user account."""
    body = request.get_json(silent=True) or {}
    username = (body.get("username") or "").strip()
    password = (body.get("password") or "").strip()

    if not username or not password:
        return jsonify({"error": "username and password are required"}), 400

    data = load_users()
    users = data.setdefault("users", [])
    next_id = max((u.get("id", 0) for u in users), default=0) + 1

    user = {
        "id": next_id,
        "username": username,
        "password": password,  # For demo only; do not store plaintext in production.
        "full_name": "",
        "birthdate": "",
        "address": "",
    }
    users.append(user)
    save_users(data)
    return jsonify({"id": user["id"]})


@app.get("/api/users")
def list_users() -> Any:
    data = load_users()
    users = data.get("users", [])
    # Expose only non-sensitive fields.
    summary = [
        {
            "id": u.get("id"),
            "username": u.get("username"),
            "full_name": u.get("full_name"),
            "birthdate": u.get("birthdate"),
            "address": u.get("address"),
        }
        for u in users
    ]
    return jsonify({"users": summary})


@app.get("/api/users/<int:user_id>")
def get_user(user_id: int) -> Any:
    data = load_users()
    for u in data.get("users", []):
        if u.get("id") == user_id:
            user = dict(u)
            user.pop("password", None)
            return jsonify(user)
    return jsonify({"error": "User not found"}), 404


@app.patch("/api/users/<int:user_id>/profile")
def update_user_profile(user_id: int) -> Any:
    body = request.get_json(silent=True) or {}
    data = load_users()
    users = data.get("users", [])

    for u in users:
        if u.get("id") == user_id:
            if "full_name" in body:
                u["full_name"] = (body.get("full_name") or "").strip()
            if "birthdate" in body:
                u["birthdate"] = (body.get("birthdate") or "").strip()
            if "address" in body:
                u["address"] = (body.get("address") or "").strip()
            save_users(data)
            user = dict(u)
            user.pop("password", None)
            return jsonify(user)

    return jsonify({"error": "User not found"}), 404


@app.post("/api/upload-biometrics")
def upload_biometrics() -> Any:
    """
    Save uploaded images into a per-user profile directory under Bio_Images,
    replacing any current images there.
    """
    files = request.files
    if not files:
        return jsonify({"message": "No files uploaded."}), 400

    # The operator or helper app must include the selected userId so we can
    # place images under the correct profile directory.
    user_id_raw = request.form.get("userId")
    try:
        user_id = int(user_id_raw) if user_id_raw is not None else None
    except ValueError:
        return jsonify({"message": "Invalid userId provided."}), 400

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"message": "User not found for uploaded biometrics."}), 404

    # Debug: Log what keys the helper app is sending
    file_keys = list(files.keys())
    app.logger.info(f"Upload biometrics - received file keys: {file_keys}")

    # Primary mapping for standard keys (finger_pos1, finger_pos2, etc.)
    mapping = {
        "face": base_dir / "Face" / "F",
        "finger_pos1": base_dir / "Finger" / "pos_1_Right_Thumb",
        "finger_pos2": base_dir / "Finger" / "pos_2_Right_Index",
        "finger_pos3": base_dir / "Finger" / "pos_3_Right_Middle",
        "finger_pos4": base_dir / "Finger" / "pos_4_Right_RIng",
        "finger_pos5": base_dir / "Finger" / "pos_5_Right_Little",
        "finger_pos6": base_dir / "Finger" / "pos_6_Left_Thumb",
        "finger_pos7": base_dir / "Finger" / "pos_7_Left_Index",
        "finger_pos8": base_dir / "Finger" / "pos_8_Left_Middle",
        "finger_pos9": base_dir / "Finger" / "pos_9_Left_Ring",
        "finger_pos10": base_dir / "Finger" / "pos_10_Left_Little",
        "iris_pos1": base_dir / "Iris" / "pos_1_Left_Eye",
        "iris_pos2": base_dir / "Iris" / "pos_2_Right_Eye",
        # Alternative mapping for Tech5 helper app naming convention
        "fp_r_thumb": base_dir / "Finger" / "pos_1_Right_Thumb",
        "fp_r_index": base_dir / "Finger" / "pos_2_Right_Index",
        "fp_r_middle": base_dir / "Finger" / "pos_3_Right_Middle",
        "fp_r_ring": base_dir / "Finger" / "pos_4_Right_RIng",
        "fp_r_pinky": base_dir / "Finger" / "pos_5_Right_Little",
        "fp_r_little": base_dir / "Finger" / "pos_5_Right_Little",
        "fp_l_thumb": base_dir / "Finger" / "pos_6_Left_Thumb",
        "fp_l_index": base_dir / "Finger" / "pos_7_Left_Index",
        "fp_l_middle": base_dir / "Finger" / "pos_8_Left_Middle",
        "fp_l_ring": base_dir / "Finger" / "pos_9_Left_Ring",
        "fp_l_pinky": base_dir / "Finger" / "pos_10_Left_Little",
        "fp_l_little": base_dir / "Finger" / "pos_10_Left_Little",
    }

    for key, target_dir in mapping.items():
        file = files.get(key)
        if not file:
            continue
        target_dir.mkdir(parents=True, exist_ok=True)

        # Remove old image files so the new one is always picked.
        for pattern in IMAGE_PATTERNS:
            for existing in target_dir.glob(pattern):
                try:
                    existing.unlink()
                except OSError:
                    app.logger.warning("Could not delete %s", existing)

        filename = secure_filename(file.filename) or f"{key}.jpg"
        dest = target_dir / filename
        file.save(dest)
        app.logger.info("Saved %s to %s", key, dest)

    return jsonify({"message": "Biometrics uploaded."})


@app.get("/api/biometrics-status")
def biometrics_status() -> Any:
    """Return which biometrics exist for the given user profile."""
    user_id_raw = request.args.get("userId")
    try:
        user_id = int(user_id_raw) if user_id_raw is not None else None
    except ValueError:
        return jsonify({"error": "Invalid userId provided."}), 400

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    def has_any_image(path: Path) -> bool:
        if not path.exists():
            return False
        if path.is_dir():
            for pattern in IMAGE_PATTERNS:
                if any(path.glob(pattern)):
                    return True
            return False
        return True

    face_dir = base_dir / "Face" / "F"
    finger1_dir = base_dir / "Finger" / "pos_1_Right_Thumb"
    finger2_dir = base_dir / "Finger" / "pos_2_Right_Index"
    iris1_dir = base_dir / "Iris" / "pos_1_Left_Eye"
    iris2_dir = base_dir / "Iris" / "pos_2_Right_Eye"

    has_face = has_any_image(face_dir)
    has_finger1 = has_any_image(finger1_dir)
    has_finger2 = has_any_image(finger2_dir)
    has_iris1 = has_any_image(iris1_dir)
    has_iris2 = has_any_image(iris2_dir)

    any_biometrics = has_face or has_finger1 or has_finger2 or has_iris1 or has_iris2

    return jsonify(
        {
            "hasFace": has_face,
            "hasFingerPos1": has_finger1,
            "hasFingerPos2": has_finger2,
            "hasIrisPos1": has_iris1,
            "hasIrisPos2": has_iris2,
            "anyBiometrics": any_biometrics,
        }
    )


@app.post("/api/processRequest")
def api_process_request() -> Any:
    """
    Generic ABIS proxy endpoint for the modern frontend.
    It accepts the raw payload built by the frontend and forwards it
    to the appropriate Tech5 ABIS URL, then returns the JSON response.
    """
    body = request.get_json(silent=True) or {}
    request_type = (body.get("request_type") or "").strip().lower()

    # By default, forward to the main processRequest URL. Use the
    # dedicated verify URL only for verification-type requests.
    target_url = ABIS_PROCESS_URL
    if request_type == "verification":
        target_url = ABIS_VERIFY_URL

    response = call_abis(target_url, body)
    return jsonify(response)


@app.get("/api/biometrics-preview")
def biometrics_preview() -> Any:
    """
    Return helper-captured biometrics as base64 so richer frontends
    (e.g. the Tech5 voter registration UI) can display them directly.

    This reads from the same Bio_Images/<profile>/ layout that
    /api/biometrics-status and the enroll/identification endpoints use.

    SECURITY: Requires birthdate verification to protect biometric data.
    """
    user_id_raw = request.args.get("userId")
    birthdate_provided = request.args.get("birthdate", "").strip()

    try:
        user_id = int(user_id_raw) if user_id_raw is not None else None
    except ValueError:
        return jsonify({"error": "Invalid userId provided."}), 400

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    # SECURITY CHECK: Verify birthdate before returning biometric data
    if user is not None:
        user_birthdate = (user.get("birthdate") or "").strip()
        if user_birthdate and user_birthdate != birthdate_provided:
            app.logger.warning(
                f"Biometrics access denied for user {user_id}: birthdate mismatch"
            )
            return jsonify({
                "error": "Birthdate verification failed. Please enter the correct birthdate.",
                "requiresBirthdate": True
            }), 403

    # Face
    face_dir = base_dir / "Face" / "F"
    face_b64 = read_image_as_base64(face_dir)

    # Fingers – map to the same logical names used in the rich frontend.
    finger_paths: Dict[str, Path] = {
        "RightThumb": base_dir / "Finger" / "pos_1_Right_Thumb",
        "RightIndex": base_dir / "Finger" / "pos_2_Right_Index",
        "RightMiddle": base_dir / "Finger" / "pos_3_Right_Middle",
        "RightRing": base_dir / "Finger" / "pos_4_Right_RIng",
        "RightLittle": base_dir / "Finger" / "pos_5_Right_Little",
        "LeftThumb": base_dir / "Finger" / "pos_6_Left_Thumb",
        "LeftIndex": base_dir / "Finger" / "pos_7_Left_Index",
        "LeftMiddle": base_dir / "Finger" / "pos_8_Left_Middle",
        "LeftRing": base_dir / "Finger" / "pos_9_Left_Ring",
        "LeftLittle": base_dir / "Finger" / "pos_10_Left_Little",
    }
    fingers: Dict[str, str] = {}
    for name, path in finger_paths.items():
        data = read_image_as_base64(path)
        if data is not None:
            fingers[name] = data

    # Iris
    iris_left_dir = base_dir / "Iris" / "pos_1_Left_Eye"
    iris_right_dir = base_dir / "Iris" / "pos_2_Right_Eye"
    iris_left_b64 = read_image_as_base64(iris_left_dir)
    iris_right_b64 = read_image_as_base64(iris_right_dir)
    iris: Dict[str, str] = {}
    if iris_left_b64 is not None:
        iris["Left"] = iris_left_b64
    if iris_right_b64 is not None:
        iris["Right"] = iris_right_b64

    any_biometrics = bool(face_b64 or fingers or iris)

    return jsonify(
        {
            "userId": user_id,
            "hasBiometrics": any_biometrics,
            "face": face_b64,
            "fingers": fingers,
            "iris": iris,
        }
    )


@app.post("/api/enroll")
def api_enroll() -> Any:
    if not ENROLL_TEMPLATE.exists():
        return jsonify({"error": "Enroll_All.json not found"}), 500

    body = request.get_json(silent=True) or {}
    user_id = body.get("userId")
    custom_encounter_id = body.get("encounter_id")

    data = json.loads(ENROLL_TEMPLATE.read_text(encoding="utf-8"))

    # Randomize identifiers and set encounter_id from request or user profile.
    original_tid = data.get("tid")
    data["tid"] = random_like(original_tid)

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    # Priority: custom encounter_id from request > user full_name > username
    if custom_encounter_id:
        data["encounter_id"] = custom_encounter_id
    elif user is not None:
        full_name = user.get("full_name") or user.get("username")
        data["encounter_id"] = full_name

    finger_section = data.get("finger_data")
    if isinstance(finger_section, dict):
        populate_section(
            finger_section.get("live_scan_plain"),
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data.live_scan_plain",
        )
    else:
        populate_section(
            finger_section,
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data",
        )

    populate_section(data.get("iris_data"), IRIS_FILES_ENROLL, base_dir, "iris_data")
    populate_section(data.get("face_data"), FACE_FILES_ENROLL, base_dir, "face_data")

    # Add tenant_code to the ABIS payload
    tenant_code = body.get("tenantCode", "tech5")
    data["tenant_code"] = tenant_code

    # Optionally mirror populated JSON to a file for debugging.
    (BASE_DIR / "populated.json").write_text(json.dumps(data, indent=2), encoding="utf-8")

    # NOTE: Do NOT pre-create person/encounter records here.
    # ABIS will create the encounter record itself during enrollment.
    # Pre-creating causes "Record already exists" errors in ABIS.

    response = call_abis(ABIS_PROCESS_URL, data)
    return jsonify(response)


@app.post("/api/identification")
def api_identification() -> Any:
    if not IDENTIFICATION_TEMPLATE.exists():
        return jsonify({"error": "Identification_All.json not found"}), 500

    body = request.get_json(silent=True) or {}
    user_id = body.get("userId")

    data = json.loads(IDENTIFICATION_TEMPLATE.read_text(encoding="utf-8"))

    # For identification with biometrics, the backend must not receive a
    # non-empty encounter_id, otherwise it returns error 2042.
    # We randomize tid and keep encounter_id from the template (typically null).
    original_tid = data.get("tid")
    data["tid"] = random_like(original_tid)

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    finger_section = data.get("finger_data")
    if isinstance(finger_section, dict):
        populate_section(
            finger_section.get("live_scan_plain"),
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data.live_scan_plain",
        )
    else:
        populate_section(
            finger_section,
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data",
        )

    populate_section(data.get("iris_data"), IRIS_FILES_ENROLL, base_dir, "iris_data")
    populate_section(data.get("face_data"), FACE_FILES_ENROLL, base_dir, "face_data")

    (BASE_DIR / "populated_identification.json").write_text(
        json.dumps(data, indent=2), encoding="utf-8"
    )

    response = call_abis(ABIS_PROCESS_URL, data)
    return jsonify(response)


@app.post("/api/id-to-bio")
def api_id_to_bio() -> Any:
    if not ID_TO_BIO_TEMPLATE.exists():
        return jsonify({"error": "ID_TO_BIO_All.json not found"}), 500

    body = request.get_json(silent=True) or {}
    reference_id = body.get("referenceId")
    user_id = body.get("userId")

    data = json.loads(ID_TO_BIO_TEMPLATE.read_text(encoding="utf-8"))

    original_tid = data.get("tid")
    data["tid"] = random_like(original_tid)

    if reference_id:
        data["referenceIds"] = [reference_id]

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    if user is not None:
        full_name = user.get("full_name") or user.get("username")
        data["encounter_id"] = full_name

    finger_section = data.get("finger_data")
    if isinstance(finger_section, dict):
        populate_section(
            finger_section.get("live_scan_plain"),
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data.live_scan_plain",
        )
    else:
        populate_section(
            finger_section,
            FINGER_FILES_ENROLL,
            base_dir,
            "finger_data",
        )

    populate_section(data.get("iris_data"), IRIS_FILES_ENROLL, base_dir, "iris_data")
    populate_section(data.get("face_data"), FACE_FILES_ENROLL, base_dir, "face_data")

    (BASE_DIR / "populated_id_to_bio.json").write_text(
        json.dumps(data, indent=2), encoding="utf-8"
    )

    response = call_abis(ABIS_PROCESS_URL, data)
    return jsonify(response)


@app.post("/api/verification")
def api_verification() -> Any:
    if not VERIFICATION_TEMPLATE.exists():
        return jsonify({"error": "Verification_All.json not found"}), 500

    body = request.get_json(silent=True) or {}
    user_id = body.get("userId")

    data = json.loads(VERIFICATION_TEMPLATE.read_text(encoding="utf-8"))

    original_tid = data.get("tid")
    data["tid"] = random_like(original_tid)

    user, base_dir = get_user_and_base_dir(user_id)
    if user_id is not None and user is None:
        return jsonify({"error": "User not found"}), 404

    if user is not None:
        full_name = user.get("full_name") or user.get("username")
        data["encounter_id"] = full_name

    # probeFace: single image
    probe_face = data.get("probeFace")
    if isinstance(probe_face, dict):
        face_dir = base_dir / "Face" / "F"
        face_b64 = read_image_as_base64(face_dir)
        if face_b64 is not None:
            probe_face["data"] = face_b64

    # probeFingers.live_scan_plain positions 1 and 2
    probe_fingers = data.get("probeFingers")
    if isinstance(probe_fingers, dict):
        populate_section(
            probe_fingers.get("live_scan_plain"),
            FINGER_FILES_VERIF,
            base_dir,
            "probeFingers.live_scan_plain",
        )

    # probeIris positions 1 and 2
    probe_iris_section = data.get("probeIris")
    if isinstance(probe_iris_section, list):
        populate_section(
            probe_iris_section,
            IRIS_FILES_VERIF,
            base_dir,
            "probeIris",
        )

    (BASE_DIR / "populated_verification.json").write_text(
        json.dumps(data, indent=2), encoding="utf-8"
    )

    response = call_abis(ABIS_VERIFY_URL, data)
    return jsonify(response)


if __name__ == "__main__":
    # Development server: visit http://localhost:5000/
    app.run(host="0.0.0.0", port=5000, debug=True)
