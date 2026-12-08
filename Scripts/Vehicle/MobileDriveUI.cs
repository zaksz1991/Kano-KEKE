using UnityEngine;
using UnityEngine.EventSystems;

/// <summary>
/// Wire on-screen buttons: pointer down/up sets hold flags polled each frame.
/// </summary>
public class MobileDriveUI : MonoBehaviour
{
    public KekeController keke;

    bool _accel, _brake, _left, _right;

    void Update()
    {
        if (!keke) return;
        float throttle = _accel ? 1f : _brake ? -1f : 0f;
        float steer = _left && !_right ? -1f : _right && !_left ? 1f : 0f;
        keke.SetInput(throttle, steer);
    }

    public void AccelDown() => _accel = true;
    public void AccelUp() => _accel = false;
    public void BrakeDown() => _brake = true;
    public void BrakeUp() => _brake = false;
    public void LeftDown() => _left = true;
    public void LeftUp() => _left = false;
    public void RightDown() => _right = true;
    public void RightUp() => _right = false;
}
