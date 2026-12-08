using UnityEngine;
using UnityEngine.InputSystem;

/// <summary>
/// Arcade NAPEP drive for Unity 6 mobile.
/// Left = -1, Right = +1 → move left/right in local road space (X).
/// Forward = +Z. Attach to keke root with optional Rigidbody (kinematic recommended for arcade).
/// </summary>
[RequireComponent(typeof(Transform))]
public class KekeController : MonoBehaviour
{
    [Header("Speed")]
    public float maxSpeed = 28f;
    public float accel = 22f;
    public float brakeForce = 36f;
    public float coastDrag = 8f;
    public float reverseMax = 6f;

    [Header("Steer")]
    public float steerSpeed = 10f;
    public float roadLimitX = 8.5f;
    public float leanAngle = 6f;

    [Header("Input (UI or Input System can set these)")]
    [Range(-1f, 1f)] public float throttleInput;
    [Range(-1f, 1f)] public float steerInput;

    public float CurrentSpeed { get; private set; }
    public float VelocityZ => _velocity;

    float _velocity;
    float _lateral;
    float _lean;

    /// <summary>Call from UI: throttle 1 accel, -1 brake/reverse; steer -1 left, +1 right.</summary>
    public void SetInput(float throttle, float steer)
    {
        throttleInput = Mathf.Clamp(throttle, -1f, 1f);
        steerInput = Mathf.Clamp(steer, -1f, 1f);
    }

    void Update()
    {
        // Optional keyboard (Editor / Bluetooth)
        if (Keyboard.current != null)
        {
            if (Keyboard.current.wKey.isPressed || Keyboard.current.upArrowKey.isPressed)
                throttleInput = 1f;
            else if (Keyboard.current.sKey.isPressed || Keyboard.current.downArrowKey.isPressed)
                throttleInput = -1f;
            else if (Mathf.Abs(throttleInput) < 0.01f)
                throttleInput = 0f;

            if (Keyboard.current.aKey.isPressed || Keyboard.current.leftArrowKey.isPressed)
                steerInput = -1f;
            else if (Keyboard.current.dKey.isPressed || Keyboard.current.rightArrowKey.isPressed)
                steerInput = 1f;
            else if (Mathf.Abs(steerInput) < 0.01f)
                steerInput = 0f;
        }

        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        Integrate(dt);
    }

    void Integrate(float dt)
    {
        float top = Mathf.Max(12f, maxSpeed);

        if (throttleInput > 0.05f)
        {
            if (_velocity < 0f) _velocity += 40f * dt;
            float ratio = Mathf.Clamp01(Mathf.Max(0f, _velocity) / top);
            _velocity += accel * (1f - ratio * 0.7f) * throttleInput * dt;
            if (_velocity > top) _velocity = top;
        }
        else if (throttleInput < -0.05f)
        {
            if (_velocity > 0.15f)
            {
                _velocity -= brakeForce * Mathf.Abs(throttleInput) * dt;
                if (_velocity < 0f) _velocity = 0f;
            }
            else
            {
                float rev = reverseMax * Mathf.Abs(throttleInput);
                _velocity -= 16f * dt;
                if (_velocity < -rev) _velocity = -rev;
            }
        }
        else
        {
            if (_velocity > 0f) _velocity = Mathf.Max(0f, _velocity - coastDrag * dt);
            else if (_velocity < 0f) _velocity = Mathf.Min(0f, _velocity + coastDrag * 1.4f * dt);
        }

        if (Mathf.Abs(_velocity) < 0.05f) _velocity = 0f;
        CurrentSpeed = Mathf.Abs(_velocity);

        float speedFactor = Mathf.Clamp(CurrentSpeed / 8f, 0.2f, 1f);
        float latMax = steerSpeed * speedFactor;
        if (Mathf.Abs(steerInput) < 0.04f)
        {
            _lateral *= 0.5f;
            if (Mathf.Abs(_lateral) < 0.1f) _lateral = 0f;
        }
        else
        {
            // -1 left → negative X, +1 right → positive X (Nigeria right-hand dual road)
            float targetLat = steerInput * latMax;
            _lateral = Mathf.Lerp(_lateral, targetLat, 1f - Mathf.Exp(-12f * dt));
        }

        Vector3 p = transform.position;
        p.x += _lateral * dt;
        p.z += _velocity * dt;
        p.x = Mathf.Clamp(p.x, -roadLimitX, roadLimitX);
        transform.position = p;

        float targetLean = -steerInput * leanAngle * Mathf.Clamp01(CurrentSpeed / 12f);
        _lean = Mathf.Lerp(_lean, targetLean, 1f - Mathf.Exp(-8f * dt));
        transform.rotation = Quaternion.Euler(0f, 0f, _lean);
    }
}
