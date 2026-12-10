using UnityEngine;

/// <summary>
/// Toast when driving on oncoming side too long.
/// </summary>
public class WrongWayWarn : MonoBehaviour
{
    public KekeController keke;
    public float grace = 3f;
    float _t;
    float _nextToast;

    void Update()
    {
        if (!keke) keke = GetComponent<KekeController>();
        if (!keke) return;
        float x = transform.position.x;
        if (KekeLaneDrive.IsWrongWay(x, keke.CurrentSpeed))
        {
            _t += Time.deltaTime;
            if (_t > grace && Time.time > _nextToast)
            {
                _nextToast = Time.time + 5f;
                Debug.Log("[Lane] Keep right on dual carriageway");
                var hold = GetComponent<ShiftPassengerHold>();
                // optional: use toast via a small bridge — log is enough for now
            }
        }
        else _t = 0f;
    }
}
