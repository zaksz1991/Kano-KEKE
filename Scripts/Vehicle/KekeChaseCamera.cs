using UnityEngine;

public class KekeChaseCamera : MonoBehaviour
{
    public Transform target;
    public Vector3 offset = new Vector3(0f, 4.5f, -12f);
    public Vector3 lookOffset = new Vector3(0f, 1.2f, 8f);
    public float follow = 6f;

    void LateUpdate()
    {
        if (!target) return;
        Vector3 desired = target.position + offset;
        transform.position = Vector3.Lerp(transform.position, desired, 1f - Mathf.Exp(-follow * Time.deltaTime));
        transform.LookAt(target.position + lookOffset);
    }
}
